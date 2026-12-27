import { createHash } from 'node:crypto';
import { chmod, lstat, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import pinned from './binary-release.json';
import { readReleaseArchive } from './archive';
import { waitFor } from './http';

export type BinaryRelease = typeof pinned;
export interface ProvisionOptions {
  platform?: string;
  arch?: string;
  release?: BinaryRelease;
  fetcher?: typeof fetch;
  timeoutMs?: number;
  idleMs?: number;
  validate?: (path: string, version: string, signal: AbortSignal) => Promise<void>;
}

export const pinnedRelease: BinaryRelease = pinned;
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

// Move a damaged directory aside rather than deleting files another worker may be replacing.
async function publish(stage: string, destination: string, cached: () => Promise<boolean>) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await rename(stage, destination);
    } catch (error) {
      if (await cached()) return;
      if (attempt === 2) throw error;
    }
    try {
      await rename(destination, `${stage}.invalid-${attempt}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
}

export class BinaryProvisioner {
  private pending: Promise<string> | null = null;
  constructor(
    private readonly dataDir: string,
    private readonly options: ProvisionOptions = {},
  ) {}

  // This signal belongs to the worker lifetime, not an individual RPC caller.
  async get(signal: AbortSignal, started?: () => void): Promise<string> {
    signal.throwIfAborted();
    this.pending ??= this.ensure(signal, started).finally(() => {
      this.pending = null;
    });
    return this.pending;
  }

  private async ensure(signal: AbortSignal, started?: () => void): Promise<string> {
    const {
      platform = process.platform,
      arch = process.arch,
      release = pinnedRelease,
    } = this.options;
    const key = `${platform}-${arch}`;
    const asset = release.platforms[key as keyof typeof release.platforms];
    if (!asset)
      throw new Error(
        `No pinned Highwater binary is available for ${key}. Set Highwater binary to an explicit executable.`,
      );
    const executable = platform === 'win32' ? 'highwater.exe' : 'highwater';
    const directory = `highwater-${release.version}-${asset.target}`;
    const parent = join(this.dataDir, 'binaries', release.version);
    const destination = join(parent, `${asset.target}-${asset.binarySha256}`);
    const binary = join(destination, executable);
    const cached = async () => {
      try {
        if (!(await lstat(destination)).isDirectory()) return false;
        const info = await lstat(binary);
        if (
          !info.isFile() ||
          info.size !== asset.binaryBytes ||
          !(await lstat(join(destination, 'LICENSE'))).isFile()
        )
          return false;
        if (sha(await readFile(binary, { signal })) !== asset.binarySha256) return false;
        await chmod(binary, 0o700);
        return true;
      } catch (error) {
        if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? ''))
          return false;
        throw error;
      }
    };
    let bounded = signal;
    const idle = new AbortController();
    try {
      for (const path of [join(this.dataDir, 'binaries'), parent]) {
        await mkdir(path, { recursive: true, mode: 0o700 });
        if (!(await lstat(path)).isDirectory())
          throw new Error('Unsafe Highwater cache directory.');
      }
      if (await cached()) return binary;
      const url = `https://github.com/nickcox/highwater/releases/download/v${release.version}/${directory}.${asset.format}`;
      started?.();
      const timer = setTimeout(() => idle.abort(), this.options.idleMs ?? 30_000);
      bounded = AbortSignal.any([
        signal,
        idle.signal,
        AbortSignal.timeout(this.options.timeoutMs ?? 5 * 60_000),
      ]);
      const archive = await this.download(url, asset.archiveBytes, bounded, timer).finally(() =>
        clearTimeout(timer),
      );
      bounded = AbortSignal.any([signal, AbortSignal.timeout(20_000)]);
      if (sha(archive) !== asset.archiveSha256)
        throw new Error('Highwater archive checksum did not match the pinned release.');
      const files = await readReleaseArchive(archive, asset.format, directory, executable, bounded);
      const temp = await mkdtemp(join(parent, '.install-'));
      try {
        const stage = join(temp, 'ready');
        await mkdir(stage, { mode: 0o700 });
        const path = join(stage, executable);
        await writeFile(path, files.binary, { mode: 0o700, signal: bounded, flush: true });
        await writeFile(join(stage, 'LICENSE'), files.licence, {
          mode: 0o600,
          signal: bounded,
          flush: true,
        });
        if (this.options.validate)
          await waitFor(this.options.validate(path, release.version, bounded), bounded);
        bounded.throwIfAborted();
        await publish(stage, destination, cached);
        return binary;
      } finally {
        await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      }
    } catch (error) {
      signal.throwIfAborted();
      const detail = idle.signal.aborted
        ? 'The download timed out waiting for data.'
        : bounded.aborted
          ? 'The download or installation timed out.'
          : error instanceof Error
            ? error.message
            : String(error);
      const end = /[.!?]$/.test(detail) ? '' : '.';
      throw new Error(
        `Highwater could not be provisioned. ${detail}${end} Select Retry or set Highwater binary to an explicit executable.`,
      );
    }
  }

  private async download(
    url: string,
    bytes: number,
    signal: AbortSignal,
    timer: NodeJS.Timeout,
  ): Promise<Buffer> {
    const response = await waitFor((this.options.fetcher ?? fetch)(url, { signal }), signal);
    if (response.url && new URL(response.url).protocol !== 'https:') {
      await response.body?.cancel();
      throw new Error('Highwater download redirected away from HTTPS.');
    }
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      throw new Error(`Highwater download returned HTTP ${response.status}.`);
    }
    const length = response.headers.get('content-length');
    if (length !== null && Number(length) !== bytes) {
      await response.body.cancel();
      throw new Error('Highwater download has an unexpected size.');
    }
    const reader = response.body.getReader();
    const archive = Buffer.alloc(bytes);
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await waitFor(reader.read(), signal);
        if (done) break;
        if (value.byteLength) timer.refresh();
        if (total + value.byteLength > bytes)
          throw new Error('Highwater download exceeds the pinned size.');
        archive.set(value, total);
        total += value.byteLength;
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    if (total !== bytes) throw new Error('Highwater download is incomplete.');
    return archive;
  }
}
