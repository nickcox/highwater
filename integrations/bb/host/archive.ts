import { buffer } from 'node:stream/consumers';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { extract } from 'tar-stream';
import { fromBufferPromise } from 'yauzl';

/** The caller has verified the archive digest. Never use member names as output paths. */
export async function readReleaseArchive(
  bytes: Buffer,
  format: string,
  directory: string,
  executable: string,
  signal: AbortSignal,
) {
  const binaryPath = `${directory}/${executable}`;
  const licencePath = `${directory}/LICENSE`;
  const files = new Map<string, Buffer>();
  if (format === 'zip') {
    const zip = await fromBufferPromise(bytes);
    try {
      for await (const entry of zip.eachEntry()) {
        signal.throwIfAborted();
        if (entry.fileName === binaryPath || entry.fileName === licencePath)
          files.set(entry.fileName, await buffer(await zip.openReadStreamPromise(entry)));
      }
    } finally {
      zip.close();
    }
  } else {
    const tar = extract();
    tar.on('entry', ({ name }, stream, next) => {
      if (name === binaryPath || name === licencePath) {
        void buffer(stream).then((data) => {
          files.set(name, data);
          next();
        }, next);
      } else {
        stream.on('end', next);
        stream.resume();
      }
    });
    await pipeline([bytes], createGunzip(), tar, { signal });
  }
  const binary = files.get(binaryPath);
  const licence = files.get(licencePath);
  if (!binary || !licence)
    throw new Error('Highwater archive is missing its executable or licence.');
  return { binary, licence };
}
