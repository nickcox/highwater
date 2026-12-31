import { DatabaseSync } from 'node:sqlite';
import { chmod, copyFile, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readBody, request, waitFor, type HostFailure } from '../host/http';
import { HighwaterProcess } from '../host/process';
import { SessionCatalogue } from '../host/catalogue';
import { pinnedRelease } from '../host/provision';
import {
  binaries,
  claudeFixtures,
  repository,
  tempDirectory,
  writePi,
  expectedVersion,
} from './helpers';

async function resolve(
  server: Awaited<ReturnType<HighwaterProcess['get']>>,
  harness: 'pi' | 'claude-code' | 'opencode' = 'pi',
  id = 'probe-main',
) {
  expect(server.lazyDiscovery).toBe(true);
  return new SessionCatalogue().find(server, harness, id, new AbortController().signal);
}

const processes: HighwaterProcess[] = [];
const directories: string[] = [];
afterEach(async () => {
  for (const process of processes.splice(0)) await process.dispose();
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});
async function setup(options: Partial<ConstructorParameters<typeof HighwaterProcess>[0]> = {}) {
  const home = await tempDirectory();
  directories.push(home);
  const value = new HighwaterProcess({
    home,
    dataDir: join(home, 'data'),
    env: { PATH: process.env.PATH },
    ...options,
  });
  processes.push(value);
  return { home, value };
}
async function executable(home: string, body: string) {
  const path = join(home, 'fake-highwater');
  await writeFile(path, `#!${process.execPath}\n${body}\n`);
  await chmod(path, 0o700);
  return path;
}

describe.each(binaries)('real process: %s', (binary) => {
  it('starts once for concurrent calls, restarts after exit and stops on disposal', async () => {
    const { home, value } = await setup();
    await writePi(home);
    const servers = await Promise.all(Array.from({ length: 5 }, () => value.get(binary)));
    expect(new Set(servers.map((server) => server.pid)).size).toBe(1);
    const first = servers[0];
    expect(await resolve(first)).toMatch(/^pi-/);
    expect((await fetch(first.baseUrl + '/api/sessions')).status).toBe(501);
    process.kill(first.pid, 'SIGTERM');
    await expect.poll(() => first.signal.aborted).toBe(true);
    const restarted = await value.get(binary);
    expect(restarted.pid).not.toBe(first.pid);
    expect(restarted.generation).toBeGreaterThan(first.generation);
    await value.dispose();
    expect(restarted.signal.aborted).toBe(true);
    expect(() => process.kill(restarted.pid, 0)).toThrow();
  });
  it('isolates a broken default OpenCode database and detects its appearance', async () => {
    const { home, value } = await setup();
    await writePi(home);
    const first = await value.get(binary);
    expect(first.lazyOpenCode).toBe(true);
    expect(await resolve(first, 'opencode', 'ses_missing')).toBeNull();
    const dir = join(home, '.local/share/opencode');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'opencode.db'), 'not SQLite');
    const next = await value.get(binary);
    expect(next.generation).toBeGreaterThan(first.generation);
    await expect(resolve(next, 'opencode', 'ses_missing')).rejects.toMatchObject({
      httpStatus: 422,
      code: 'SESSION_PARSE_FAILED',
    });
    expect(await resolve(next)).toMatch(/^pi-/);
    expect((await value.get(binary)).pid).toBe(next.pid);
  });
  it('rejects a symlink instead of choosing another OpenCode database and keeps Pi available', async () => {
    const { home, value } = await setup();
    await writePi(home);
    const dir = join(home, '.local/share/opencode');
    await mkdir(dir, { recursive: true });
    const db = new DatabaseSync(join(dir, 'opencode.db'));
    try {
      for (const name of ['modern-schema.sql', 'modern.sql'])
        db.exec(await readFile(join(repository, 'fixtures/opencode', name), 'utf8'));
    } finally {
      db.close();
    }
    const link = join(dir, 'opencode-stable.db');
    await symlink('opencode.db', link);
    const server = await value.get(binary);
    await expect(resolve(server, 'opencode', 'ses_modern')).rejects.toMatchObject({
      httpStatus: 503,
      code: 'SESSION_SOURCE_UNAVAILABLE',
      message: expect.stringContaining('symbolic link'),
    });
    expect(await resolve(server)).toMatch(/^pi-/);
    await rm(link);
    expect(await resolve(await value.get(binary), 'opencode', 'ses_modern')).toMatch(/^opencode-/);
  });
  it('rejects invalid queries and foreign origins and refreshes new and deleted files', async () => {
    const { home, value } = await setup();
    await writePi(home);
    const server = await value.get(binary);
    const endpoint = server.baseUrl + '/api/sessions/resolve?';
    for (const query of [
      '',
      'harness=pi',
      'harness=pi&providerThreadId=',
      'harness=codex&providerThreadId=short',
      'harness=acp-opencode&providerThreadId=test',
      'harness=opencode&providerThreadId=bad%00id',
      'harness=pi&providerThreadId=a&path=b',
      'harness=claude-code&providerThreadId=..%2Ffile',
      `harness=pi&providerThreadId=${'a'.repeat(257)}`,
    ]) {
      expect((await fetch(endpoint + query)).status).toBe(400);
    }
    expect(
      (
        await fetch(endpoint + 'harness=pi&providerThreadId=probe-main', {
          headers: { Origin: 'https://example.org' },
        })
      ).status,
    ).toBe(403);
    const first = await resolve(server);
    const path = await writePi(home, 'later');
    await expect.poll(() => resolve(server, 'pi', 'later'), { timeout: 10000 }).toMatch(/^pi-/);
    await rm(path);
    await expect.poll(() => resolve(server, 'pi', 'later'), { timeout: 10000 }).toBeNull();
    expect(await resolve(server)).toBe(first);
  });
  it('serves Pi through appends and recovers from an unreadable Codex folder', async () => {
    const { home, value } = await setup();
    const path = await writePi(home);
    const codex = join(home, '.codex');
    await mkdir(codex);
    const sessions = join(codex, 'sessions');
    await writeFile(sessions, 'not a directory');
    const server = await value.get(binary);
    const id = await resolve(server);
    expect(id).toMatch(/^pi-/);
    const check = () =>
      fetch(
        `${server.baseUrl}/api/sessions/resolve?harness=codex&providerThreadId=01a10000-0000-7000-8000-000000000006`,
      );
    expect((await check()).status).toBe(503);
    await writeFile(path, '\n', { flag: 'a' });
    const analysis = () => fetch(`${server.baseUrl}/api/sessions/${id}/analysis`);
    expect((await analysis()).status).toBe(200);
    await writeFile(path, '\n', { flag: 'a' });
    await rm(sessions);
    await mkdir(sessions);
    await expect.poll(async () => (await check()).status, { timeout: 10000 }).toBe(200);
    expect(await (await check()).json()).toEqual({ sessionId: null });
    expect((await analysis()).status).toBe(200);
    expect((await value.get(binary)).pid).toBe(server.pid);
  });
  it('uses a placeholder to suppress default sources, then restarts when the real Pi root appears', async () => {
    const { home, value } = await setup();
    await claudeFixtures(home);
    const initial = await value.get(binary);
    expect(await resolve(initial)).toBeNull();
    expect(await resolve(initial, 'claude-code', 'simple')).toMatch(/^claude-code-/);
    const { locations } = await (await fetch(initial.baseUrl + '/api/source-locations')).json();
    expect(locations.filter(({ paths }: { paths: string[] }) => paths.length > 0)).toEqual([
      { label: 'Pi', option: '--pi-root', paths: [join(home, 'data', 'empty-pi-sessions')] },
      { label: 'Claude Code', option: '--claude-root', paths: [join(home, '.claude', 'projects')] },
    ]);
    await writePi(home);
    const next = await value.get(binary);
    expect(next.pid).not.toBe(initial.pid);
    expect(initial.signal.aborted).toBe(true);
    expect(await resolve(next)).toMatch(/^pi-/);
  });
});

it('reports a process killed during a request as a temporary failure', async () => {
  const { home, value } = await setup();
  // Answers no request fully: odd paths get headers and part of a body first.
  const path = await executable(
    home,
    `if (process.argv[2] === '--version') console.log('highwater ${expectedVersion}');
     else {
       const server = require('node:http').createServer((request, response) => {
         if (request.url === '/1') response.write('{');
       });
       server.listen(0, '127.0.0.1', () =>
         console.log('Listening on http://127.0.0.1:' + server.address().port));
     }`,
  );
  const codes: string[] = [];
  for (let attempt = 0; attempt < 30; attempt++) {
    const server = await value.get(path);
    const result = request(server, `/${attempt % 2}`, null, 5000, (response) =>
      readBody(response, 1024),
    );
    // Give the request time to reach the server, and for odd paths to receive the headers.
    await new Promise((resolve) => setTimeout(resolve, 20));
    process.kill(server.pid, 'SIGKILL');
    codes.push(
      await result.then(
        () => 'ok',
        (error: HostFailure) => error.code,
      ),
    );
    await expect.poll(() => server.signal.aborted).toBe(true);
  }
  for (const code of codes) expect(['connectionFailed', 'processStopped']).toContain(code);
}, 60_000);

it('handles a late rejection when the caller has already cancelled', async () => {
  const work = Promise.reject(new Error('late failure'));
  await expect(waitFor(work, AbortSignal.abort())).rejects.toMatchObject({ name: 'AbortError' });
});

describe('process states', () => {
  it('shares a failed download across cancellation, polling and concurrent callers until Retry', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(() => new Promise(() => {}));
    const { value } = await setup({
      env: { PATH: '' },
      statusWaitMs: 20,
      provisioning: { fetcher, timeoutMs: 250 },
    });
    const caller = new AbortController();
    const first = value.status(null, caller.signal);
    const waiting = Array.from({ length: 5 }, () => value.status(null));
    caller.abort();
    await expect(first).rejects.toThrow();
    expect(await Promise.all(waiting)).toEqual(Array(5).fill({ state: 'installing' }));
    expect(await value.status(null)).toEqual({ state: 'installing' });
    await vi.waitFor(async () =>
      expect(await value.status(null)).toMatchObject({
        state: 'failed',
        message: expect.stringMatching(/timed out.*Retry/),
      }),
    );
    expect((await value.status(null)).state).toBe('failed');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect((await value.status(null, undefined, true)).state).toBe('installing');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('allows the next request to download again after the failure wait ends', async () => {
    let now = 0;
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'));
    const { value } = await setup({ now: () => now, env: { PATH: '' }, provisioning: { fetcher } });
    const failed = await value.status(null);
    expect(failed).toMatchObject({ state: 'failed', message: expect.stringContaining('offline') });
    now = 59_999;
    expect(await value.status(null)).toEqual(failed);
    expect(fetcher).toHaveBeenCalledTimes(1);
    now++;
    await value.status(null);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('cancels a stalled automatic download when an explicit path is selected', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(() => new Promise(() => {}));
    const { value } = await setup({
      env: { PATH: '' },
      provisioning: { fetcher, timeoutMs: 1500 },
    });
    const first = value.status(null);
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalled());
    const changed = value.status(binaries[0]);
    expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect((await changed).state).toBe('ready');
    expect(await first).toEqual({ state: 'installing' });
  });
  it('clears a stored download failure when another request starts the server', async () => {
    const env = { PATH: '' };
    const { value } = await setup({
      env,
      provisioning: {
        fetcher: async () => {
          throw new Error('offline');
        },
      },
    });
    expect((await value.status(null)).state).toBe('failed');
    env.PATH = join(binaries[0], '..');
    await value.get(null);
    expect((await value.status(null)).state).toBe('ready');
  });
  it.each([
    ['matching', expectedVersion],
    ['newer', '0.0.1'],
  ])('uses a %s executable from PATH and gives an explicit override precedence', async (_, pin) => {
    const env = { PATH: '' };
    const fetcher = vi.fn<typeof fetch>();
    const { home, value } = await setup({
      env,
      provisioning: { release: { ...pinnedRelease, version: pin }, fetcher },
    });
    env.PATH = home;
    const path = join(home, process.platform === 'win32' ? 'highwater.exe' : 'highwater');
    await copyFile(binaries[0], path);
    await chmod(path, 0o700);
    const server = await value.get(null);
    expect(server.version).toBe(expectedVersion);
    expect(await resolve(server)).toBeNull();
    expect((await value.get(null)).pid).toBe(server.pid);
    expect(await value.status(join(home, 'missing-override'))).toEqual({ state: 'missing' });
    expect(server.signal.aborted).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('reports missing binaries and supports explicit overrides', async () => {
    const { home, value } = await setup();
    expect(await value.status(join(home, 'does-not-exist'))).toEqual({ state: 'missing' });
    expect(await value.status(binaries[0])).toMatchObject({
      state: 'ready',
      version: expectedVersion,
    });
    const pid = value.pid;
    expect(await value.status(join(home, 'also-missing'))).toEqual({ state: 'missing' });
    expect(() => process.kill(pid!, 0)).toThrow();
  });
  it.skipIf(process.platform === 'win32')(
    'rejects an explicit Highwater older than 0.9.0',
    async () => {
      const { home, value } = await setup({ env: { PATH: process.env.PATH } });
      const path = await executable(home, `console.log('highwater 0.8.0')`);
      expect(await value.status(path)).toMatchObject({
        state: 'failed',
        message: expect.stringContaining('0.9.0'),
      });
    },
  );
  it.skipIf(process.platform === 'win32').each(['0.9.0', '1.3.0'])(
    'starts %s once with the correct source options and disables session figures',
    async (version) => {
      const { home, value } = await setup({
        env: {
          PATH: process.env.PATH,
          HIGHWATER_NO_SESSION_FIGURES: '0',
        },
      });
      await claudeFixtures(home);
      const codex = join(home, '.codex');
      await mkdir(codex);
      const dir = join(home, '.local/share/opencode');
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'opencode.db'), 'unused');
      const starts = join(home, 'starts');
      const path = await executable(
        home,
        `if (process.argv.includes('--version')) console.log('highwater ${version}');
else {
  require('node:fs').appendFileSync(${JSON.stringify(starts)}, JSON.stringify(process.argv.slice(2)) + '\\n');
  if (process.env.HIGHWATER_LAZY_DISCOVERY !== '1' || process.env.HIGHWATER_NO_SESSION_FIGURES !== '1' ||
      process.env.HIGHWATER_NO_SESSION_CACHE !== undefined ||
      process.env.HIGHWATER_NO_PROMPT_SEARCH !== undefined) process.exit(2);
  require('node:http').createServer().listen(0, '127.0.0.1', function () {
    if ('${version}' === '1.3.0') console.log('Highwater capability: lazy-discovery-v1');
    console.log('Listening on http://127.0.0.1:' + this.address().port);
  });
}`,
      );
      expect(await value.status(path)).toEqual({ state: 'ready', version });
      const server = await value.get(path);
      expect(server.lazyDiscovery).toBe(version === '1.3.0');
      expect(server.lazyOpenCode).toBe(false);
      const pi = join(home, 'data', 'empty-pi-sessions');
      const piArgs = ['--pi-root', pi, '--no-default-sources'];
      expect(JSON.parse(await readFile(starts, 'utf8'))).toEqual([
        'serve',
        '--port',
        '0',
        ...piArgs,
        '--claude-root',
        join(home, '.claude', 'projects'),
        '--codex-home',
        codex,
      ]);
      expect(value.pid).toBeDefined();
      const malformed = join(home, 'malformed-highwater');
      await writeFile(malformed, `#!${process.execPath}\nconsole.log("not a version");\n`);
      await chmod(malformed, 0o700);
      expect(await value.status(malformed)).toMatchObject({ state: 'failed' });
    },
  );
  it.skipIf(process.platform === 'win32')(
    'bounds startup output and backs off after three failed starts',
    async () => {
      let now = 0;
      const { home, value } = await setup({ now: () => now });
      const counter = join(home, 'starts');
      const path = await executable(
        home,
        `
      if (process.argv.includes('--version')) console.log('highwater ${expectedVersion}');
      else {
        require('node:fs').appendFileSync(${JSON.stringify(counter)}, 'start\\n');
        for (let i = 0; i < 30; i++) console.error('failure ' + i);
        process.exit(2);
      }
    `,
      );
      for (let i = 0; i < 4; i++) {
        const status = await value.status(path);
        expect(status.state).toBe('failed');
        if (status.state === 'failed') {
          expect(status.message).toContain('failure 29');
          expect(status.message).not.toContain('failure 0\n');
        }
      }
      expect((await readFile(counter, 'utf8')).trim().split('\n')).toHaveLength(3);
      now = 60_001;
      await value.status(path);
      expect((await readFile(counter, 'utf8')).trim().split('\n')).toHaveLength(4);
    },
  );
  it.skipIf(process.platform === 'win32')(
    'times out silent startups and force-stops a child that ignores SIGTERM',
    async () => {
      const { home, value } = await setup({ startTimeoutMs: 300, stopGraceMs: 75 });
      const path = await executable(
        home,
        `
      if (process.argv.includes('--version')) console.log('highwater ${expectedVersion}');
      else { process.on('SIGTERM', () => process.stderr.write('ignoring SIGTERM\\n')); setInterval(() => {}, 1000); }
    `,
      );
      const status = await value.status(path);
      expect(status).toMatchObject({ state: 'failed' });
      if (status.state === 'failed') {
        expect(status.message).toContain('startup timed out');
        expect(status.message).toContain('ignoring SIGTERM');
      }
      expect(value.pid).toBeUndefined();
    },
  );
  it.skipIf(process.platform === 'win32')(
    'does not leave a version probe alive after timeout or disposal',
    async () => {
      const { home, value } = await setup({ probeTimeoutMs: 1000 });
      const pidFile = join(home, 'probe-pid');
      const path = await executable(
        home,
        `
      require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));
      process.on('SIGTERM', () => {});
      setInterval(() => {}, 1000);
    `,
      );
      expect(await value.status(path)).toMatchObject({ state: 'failed' });
      const timedOutPid = Number(await readFile(pidFile, 'utf8'));
      expect(() => process.kill(timedOutPid, 0)).toThrow();
      await rm(pidFile);
      const pending = value.status(path);
      await expect.poll(async () => readFile(pidFile, 'utf8').catch(() => '')).toMatch(/^\d+$/);
      const cancelledPid = Number(await readFile(pidFile, 'utf8'));
      await value.dispose();
      expect(await pending).toMatchObject({ state: 'failed' });
      await expect
        .poll(() => {
          try {
            process.kill(cancelledPid, 0);
            return true;
          } catch {
            return false;
          }
        })
        .toBe(false);
    },
  );

  it('resolves custom session folders from the supplied host environment', async () => {
    const home = await tempDirectory();
    directories.push(home);
    await writePi(home);
    await mkdir(join(home, 'custom-claude/projects'), { recursive: true });
    const { value } = await setup({
      home,
      env: {
        PATH: process.env.PATH,
        BB_PI_BRIDGE_SESSION_DIR: join(home, '.bb/pi-bridge-sessions'),
        CLAUDE_CONFIG_DIR: join(home, 'custom-claude'),
        CODEX_HOME: join(home, 'missing-codex'),
      },
    });
    const server = await value.get(binaries[0]);
    expect(await resolve(server)).toMatch(/^pi-/);
  });
});
