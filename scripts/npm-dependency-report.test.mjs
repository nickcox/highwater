import assert from 'node:assert/strict';
import test from 'node:test';
import { report } from './npm-dependency-report.mjs';

const lock = {
  packages: {
    '': { dependencies: { lib: '^1' }, devDependencies: { tool: '1.0.0' } },
    'node_modules/lib': { version: '1.0.0' },
    'node_modules/tool': { version: '1.0.0' },
  },
};
const empty = { status: 0, stdout: '{}', stderr: '' };
const row = { current: '1.0.0', wanted: '1.1.0', latest: '2.0.0', dependent: 'project' };
const partial = { ...empty, status: 1, stdout: JSON.stringify({ lib: [row, row] }) };

test('accepts an empty report only when direct packages are current', async () => {
  assert.match(await report(lock, empty, () => '1.0.0'), /Checked 2 direct/);
  await assert.rejects(
    report(lock, empty, () => '2.0.0'),
    /Incomplete npm report/,
  );
  await assert.rejects(
    report(lock, empty, () => {
      throw new Error('HTTP 403');
    }),
    /HTTP 403/,
  );
});

test('rejects a missing dev dependency update and accepts complete npm exit 1 output', async () => {
  await assert.rejects(
    report(lock, partial, () => '2.0.0'),
    /Incomplete npm report for tool/,
  );
  const text = await report(lock, partial, (name) => (name === 'lib' ? '2.0.0' : '1.0.0'));
  assert.equal(text.match(/lib\t1.0.0\t1.1.0\t2.0.0\tproject/g).length, 1);
});

test('rejects denied transitive requests even when npm silently succeeds', async () => {
  for (const status of [403, 404]) {
    const stderr = `npm http fetch GET ${status} https://registry.npmjs.org/child 20ms`;
    await assert.rejects(
      report(lock, { ...empty, stderr }, () => '1.0.0'),
      /Incomplete npm report/,
    );
  }
});

test('rejects npm errors rather than treating them as updates', async () => {
  await assert.rejects(
    report(lock, { ...empty, status: 1, stdout: '{"error":{}}' }),
    /Invalid npm/,
  );
  await assert.rejects(report(lock, { ...empty, status: 2 }), /npm exited/);
});
