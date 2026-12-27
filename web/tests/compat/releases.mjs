// Optional offline check from the repository root in a checkout with release tags:
// node web/tests/compat/releases.mjs
// Set HIGHWATER_CONTRACT_DIR to also exercise every fresh Rust export.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

const tags = ['v0.9.0', 'v1.0.0', 'v1.1.0', 'v1.2.0'];
const show = (path) =>
  execFileSync('git', ['show', path], { encoding: 'utf8', maxBuffer: 4000000 });
const files = readdirSync('fixtures/analysis').filter((name) => name.endsWith('.json'));
const bundle = 'integrations/bb/vendor/highwater-embed.js';
function indexer(source) {
  const name = source.match(
    /function ([\w$]+)\([\w$]+\) \{(?:\n\tif [^\n]+){1,2}Unsupported analysis schema/,
  )?.[1];
  assert.ok(name, 'Cannot locate release indexer');
  const { window } = new JSDOM('', { runScripts: 'outside-only' });
  return window.eval(source.replace(/export \{[^}]+\};\s*$/, name));
}
const current = indexer(readFileSync(bundle, 'utf8'));
const directory = process.env.HIGHWATER_CONTRACT_DIR;
const exportsToCheck = directory
  ? JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8')).cases
  : [];
for (const tag of tags) {
  const released = indexer(show(`bb/${tag}:${bundle}`));
  for (const file of files) {
    const path = `fixtures/analysis/${file}`;
    current(JSON.parse(show(`${tag}:${path}`)));
    const data = JSON.parse(readFileSync(path, 'utf8'));
    released(structuredClone(data));
    for (const { tokenAnalysis: tokens } of data.modelCalls) {
      for (const key of ['additionShare', 'removalShare', 'churn']) delete tokens[key];
      for (const age of [5, 10, 20]) delete tokens.age[`tokensAtLeast${age}CallsOld`];
    }
    for (const key of [
      'callsWithComparableReconciliation',
      'callsWithCompleteReconciliation',
      'totalCalculatedTokenTurns',
      'totalTokenTurnsCoverage',
      'callsMissingProviderUsage',
    ])
      delete data.tokenAnalysis[key];
    delete data.session.missingProviderUsageCalls;
    released(data);
  }
  console.log(`${tag}: ${files.length} fixtures each way, including simulated omissions`);
  if (directory) {
    for (const { file } of exportsToCheck) {
      const json = readFileSync(join(directory, file), 'utf8');
      assert.doesNotThrow(() => released(JSON.parse(json)), `${tag}: ${file}`);
    }
    console.log(`${tag}: ${exportsToCheck.length} live exports`);
  }
}
