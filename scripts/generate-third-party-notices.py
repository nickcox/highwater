#!/usr/bin/env python3
"""Collect the third-party notices for the Highwater release archives."""

import argparse
import json
import re
import subprocess
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'THIRD_PARTY_NOTICES.md'
# Keep in step with the build matrix in .github/workflows/release.yml.
RELEASE_TARGETS = (
    'x86_64-unknown-linux-gnu',
    'aarch64-unknown-linux-gnu',
    'x86_64-apple-darwin',
    'aarch64-apple-darwin',
    'x86_64-pc-windows-msvc',
)
CORTEXKIT_REVISION = 'e36fa565524e713f5c04b8fd5cb64c5f213291cf'
LOCAL_NOTICES = (
    ('Claude tokenizer code and vocabularies from ctok',
     'https://github.com/sanderland/ctok/tree/8c43ffd3c7be467622a540f025516e49ef78d8b1/ctok',
     'data/tokenization/LICENSE.ctok'),
    ('Claude tokenizer whitespace rule from tokwc 0.1.0',
     'https://docs.rs/crate/tokwc/0.1.0/source/LICENSE', 'data/tokenization/LICENSE.tokwc'),
    ('CortexKit tokenizer code', f'https://github.com/cortexkit/commons/blob/{CORTEXKIT_REVISION}/LICENSE',
     'data/tokenization/LICENSE.cortexkit'),
    ('Gemma 4 tokenizer vocabulary repacked by cortexkit-tokens',
     'https://huggingface.co/google/gemma-4-12B-it', 'data/tokenization/LICENSE.gemma'),
    ('o200k_base vocabulary repacked by cortexkit-tokens',
     'https://github.com/openai/tiktoken', 'data/tokenization/LICENSE.tiktoken'),
    ('Unicode Character Database tables used by the tokenizer crates',
     'https://www.unicode.org/Public/16.0.0/ucd/', 'data/tokenization/LICENSE.unicode'),
    ('Model prices from models.dev', 'https://github.com/sst/models.dev',
     'data/prices/LICENSE.models.dev'),
    ('Model price corrections from wakamex/model-prices',
     'https://github.com/wakamex/model-prices', 'data/prices/LICENSE.model-prices'),
)
# These crate archives carry licence files for optional code or data. The Gemma and
# tiktoken texts are also listed with the bundled data, where their provenance is clearer.
RUST_EXCLUDED_FILES = {
    'cortexkit-tokens': {
        'data/LICENSE.ctok', 'data/LICENSE.deepseek', 'data/LICENSE.kimi', 'data/LICENSE.qwen',
    },
    'libsqlite3-sys': {'sqlcipher/LICENSE'},
}

# These crates link to Apple frameworks. Their published archives omit the upstream notice.
OBJC2_NOTICE_REVISION = '7b1abfd750a2cacaea71d6a56ecfb83cb7de560b'
OBJC2_NOTICE_CRATES = {'objc2-core-foundation', 'objc2-core-services'}

# Inspect the production output, including code from transitive npm packages and Vite's
# virtual runtime modules. A write-free build leaves the committed web and embed files alone.
WEB_MODULE_IDS = r"""
import { build, normalizePath } from 'vite';
const result = await build({ configFile: process.argv[1], logLevel: 'silent', build: { write: false } });
const moduleIds = [result].flat().flatMap(({ output }) =>
  output.flatMap((chunk) => Object.keys(chunk.modules ?? {})),
);
const viteRuntimeIds = new Set([
  '\0vite/dynamic-import-helper.js',
  '\0vite/modulepreload-polyfill.js',
  '\0vite/preload-helper.js',
  '\0vite/wasm-helper.js',
]);
const root = normalizePath(process.cwd()) + '/';
const packages = new Set();
for (const id of moduleIds) {
  if (viteRuntimeIds.has(id)) {
    packages.add('node_modules/vite');
    // Vite's native plugins supply these browser helpers through Rolldown.
    packages.add('node_modules/rolldown');
  } else if (id.startsWith('\0')) {
    throw new Error(`Unrecognised bundler module ID ${JSON.stringify(id)}. ` +
      'Check its source and licence, then update the attribution in scripts/generate-third-party-notices.py.');
  } else if (id.includes('/node_modules/')) {
    if (!id.startsWith(root)) throw new Error(`Dependency outside web/: ${id}`);
    const path = id.slice(root.length);
    const lastModule = path.lastIndexOf('/node_modules/');
    const start = lastModule < 0 ? 0 : lastModule + 1;
    const match = path.slice(start).match(/^node_modules\/(?:@[^/]+\/)?[^/]+/);
    if (!match) throw new Error(`Invalid dependency path: ${id}`);
    packages.add(path.slice(0, start) + match[0]);
  }
}
console.log(JSON.stringify([...packages].sort()));
"""


def licence_text(file):
    text = file.read_text(encoding='utf-8').rstrip('\n')
    if not text.strip():
        raise SystemExit(f'Empty licence or notice: {file}')
    return text


def block(text):
    """Use a fence longer than any run of backticks in the text."""
    fence = '`' * max(3, max(map(len, re.findall(r'`+', text)), default=0) + 1)
    return f'{fence}text\n{text}\n{fence}\n'


def licence_files(directory, excluded=()):
    """Find licence and attribution files, including those for separately vendored code."""
    prefixes = ('license', 'licence', 'copying', 'notice', 'unlicense', 'copyright')
    return sorted(
        path for path in directory.rglob('*')
        if path.name.lower().startswith(prefixes)
        and path.is_file()
        and path.relative_to(directory).as_posix() not in excluded
        and 'node_modules' not in path.relative_to(directory).parts
    )


def web_packages(*config):
    web = ROOT / 'web'
    lock = json.loads((web / 'package-lock.json').read_text(encoding='utf-8'))['packages']
    paths = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', WEB_MODULE_IDS, *config], cwd=web, encoding='utf-8'))
    if not paths:
        raise SystemExit('No npm dependencies found in the production web build')
    packages = defaultdict(set)
    for path in paths:
        directory = web / path
        package = json.loads((directory / 'package.json').read_text(encoding='utf-8'))
        name, version = package['name'], package['version']
        if lock.get(path, {}).get('version') != version:
            raise SystemExit(f'Installed npm package does not match web/package-lock.json: {path}')
        packages[f'{name} {version}'].add(directory)
    return packages


def rust_packages():
    subprocess.run(['cargo', 'fetch', '--locked', '--quiet'], cwd=ROOT, check=True)
    crates = defaultdict(set)
    for target in RELEASE_TARGETS:
        metadata = json.loads(subprocess.check_output(
            ['cargo', 'metadata', '--format-version', '1', '--locked', '--offline',
             '--filter-platform', target],
            cwd=ROOT, encoding='utf-8'))
        packages = {package['id']: package for package in metadata['packages']}
        nodes = {node['id']: node for node in metadata['resolve']['nodes']}
        root = metadata['resolve']['root']
        pending = [root]
        seen = {root}
        while pending:
            for dependency in nodes[pending.pop()]['deps']:
                package_id = dependency['pkg']
                # Include normal dependencies, including proc macros that can generate code.
                if package_id not in seen and any(
                    kind['kind'] is None for kind in dependency['dep_kinds']
                ):
                    seen.add(package_id)
                    pending.append(package_id)
        for package_id in seen - {root}:
            package = packages[package_id]
            name, version = package['name'], package['version']
            directory = Path(package['manifest_path']).parent
            features = set(nodes[package_id]['features'])
            if name == 'cortexkit-tokens':
                vcs = json.loads((directory / '.cargo_vcs_info.json').read_text(encoding='utf-8'))
                if vcs['git']['sha1'] != CORTEXKIT_REVISION:
                    raise SystemExit('Review the upstream CortexKit code licence and update its revision')
                if features != {'gemma'}:
                    raise SystemExit('Review the bundled cortexkit-tokens vocabulary notices')
                for filename in ('LICENSE.gemma', 'LICENSE.tiktoken'):
                    if licence_text(directory / 'data' / filename) != licence_text(
                        ROOT / 'data/tokenization' / filename
                    ):
                        raise SystemExit(f'Update data/tokenization/{filename} from cortexkit-tokens')
            if name == 'tiktoken' and {feature for feature in features if feature.startswith('vocab-')} != {
                'vocab-openai', 'vocab-decoder', 'vocab-cl100k_base', 'vocab-o200k_base',
                'vocab-p50k_base', 'vocab-r50k_base',
            }:
                raise SystemExit('Review the bundled tiktoken vocabulary notices')
            if name == 'tiktoken-vocab-openai' and features != {
                'cl100k_base', 'o200k_base', 'p50k_base', 'r50k_base',
            }:
                raise SystemExit('Review the bundled tiktoken-vocab-openai notices')
            if name == 'libsqlite3-sys' and (
                'bundled' not in features or 'bundled-sqlcipher' in features or 'sqlcipher' in features
            ):
                raise SystemExit('Review the bundled SQLite notice')
            declared = package['license_file']
            files = set(licence_files(directory, RUST_EXCLUDED_FILES.get(name, ())))
            if declared:
                files.add(directory / declared)
            if name in OBJC2_NOTICE_CRATES and not files:
                vcs = json.loads((directory / '.cargo_vcs_info.json').read_text(encoding='utf-8'))
                if (vcs['git']['sha1'] != OBJC2_NOTICE_REVISION
                    or package['license'] != 'Zlib OR Apache-2.0 OR MIT'):
                    raise SystemExit(f'Review the upstream licence for {name} {version}')
                files.update(ROOT / 'data/licences' / filename for filename in (
                    'NOTICE.objc2.md', 'LICENSE.objc2-apache-2.0',
                ))
            if not files:
                raise SystemExit(f'Missing licence text for Rust crate {name} {version}')
            crates[f'{name} {version}'].update(files)
    return crates


def render():
    out = [
        '# Third-party notices\n\n'
        'Licences and attributions for third-party code and data included in Highwater release '
        'archives. Regenerate with `python3 scripts/generate-third-party-notices.py`.\n'
        '\n## Bundled data and additional attributions\n',
    ]
    for name, source, path in LOCAL_NOTICES:
        out.append(f'\n### {name}\n\nSource: <{source}>\n\n{block(licence_text(ROOT / path))}')
    out.append(
        '\n### SQLite\n\n'
        'The SQLite amalgamation compiled by `libsqlite3-sys` is in the public domain. '
        'See <https://www.sqlite.org/copyright.html>.\n'
        '\n## Web interface libraries\n\n'
        'Packages contributing modules to the production browser build, including Vite’s runtime '
        'helpers. Upstream notice files may also describe components outside that build.\n'
    )
    for name, directories in sorted(web_packages().items()):
        notices = set()
        for directory in directories:
            files = licence_files(directory)
            if not files:
                raise SystemExit(f'Missing licence text for npm package {name}')
            notices.update((file.relative_to(directory).as_posix(), licence_text(file)) for file in files)
        out.append(f'\n### {name}\n')
        for path, text in sorted(notices):
            out.append(f'\n`{path}`\n\n{block(text)}')

    users = defaultdict(set)
    for name, files in rust_packages().items():
        for file in files:
            users[licence_text(file)].add(name)
    out.append(
        '\n## Rust crates\n\n'
        'Normal dependencies for the Linux, macOS and Windows release targets. Identical texts '
        'appear once under the crates that supply them. Upstream notice files may describe '
        'optional components. Highwater enables the OpenAI vocabularies in `tiktoken`, Gemma 4 '
        'and the always-included o200k_base in `cortexkit-tokens`, and standard bundled SQLite.\n'
    )
    for names, text in sorted((sorted(names), text) for text, names in users.items()):
        out.append(f'\n### {", ".join(names)}\n\n{block(text)}')
    return ''.join(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail if the notices are out of date')
    args = parser.parse_args()
    text = render()
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding='utf-8') != text:
            raise SystemExit('THIRD_PARTY_NOTICES.md is out of date; run '
                             'python3 scripts/generate-third-party-notices.py')
        print('THIRD_PARTY_NOTICES.md is current.')
    else:
        OUTPUT.write_bytes(text.encode('utf-8'))
        print(f'Wrote {OUTPUT.relative_to(ROOT)}.')


if __name__ == '__main__':
    main()
