import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// npm outdated can omit a package on E403, E404 or ETARGET without failing.
export async function report(lock, result, lookup) {
  const { status, stdout, stderr, error } = result;
  if (error) throw error;
  const denied = stderr.match(/^npm http fetch GET [45]\d\d .*$/m);
  if (denied) throw new Error(`Incomplete npm report: ${denied[0]}`);
  if (![0, 1].includes(status)) throw new Error(stderr || `npm exited with ${status}`);
  const data = JSON.parse(stdout);
  if (!data || Array.isArray(data) || typeof data !== 'object' || data.error) {
    throw new Error(`Invalid npm report: ${stdout}`);
  }

  // Check every direct dependency independently, including exact build and test pins.
  const root = lock.packages[''];
  const direct = Object.keys({ ...root.dependencies, ...root.devDependencies });
  await Promise.all(
    direct.map(async (name) => {
      const current = lock.packages[`node_modules/${name}`].version;
      const latest = await lookup(name);
      const rows = [data[name]].flat();
      if (
        !latest ||
        (current !== latest &&
          !rows.some((row) => row?.current === current && row.latest === latest))
      ) {
        throw new Error(`Incomplete npm report for ${name}: locked ${current}, registry ${latest}`);
      }
    }),
  );

  const lines = new Set();
  for (const [name, entries] of Object.entries(data)) {
    for (const row of [entries].flat()) {
      if (!row.current) continue; // Uninstalled optional peer.
      lines.add([name, row.current, row.wanted, row.latest, row.dependent].join('\t'));
    }
  }
  return [
    `Checked ${direct.length} direct packages against the registry.`,
    '    Package  Installed  Wanted by parent  Latest  Parent',
    ...[...lines].sort().map((line) => `    ${line}`),
  ].join('\n');
}

if (import.meta.main) {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const result = spawnSync(
    'npm',
    ['outdated', '--all', '--include=dev', '--json', '--loglevel=http'],
    {
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    },
  );
  console.log(
    await report(lock, result, async (name) => {
      const url = `https://registry.npmjs.org/${encodeURIComponent(name)}/latest`;
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`${name}: registry returned HTTP ${response.status}`);
      return (await response.json()).version;
    }),
  );
}
