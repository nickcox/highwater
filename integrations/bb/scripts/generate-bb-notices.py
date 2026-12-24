#!/usr/bin/env python3
"""Collect licences for the bb runtime dependencies, host bundle and embedded view."""
import argparse
import json
import runpy
from pathlib import Path

plugin = Path(__file__).resolve().parents[1]
root = plugin.parents[1]
notices = runpy.run_path(str(root / 'scripts/generate-third-party-notices.py'))
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true', help='Fail instead of writing stale notices')
args = parser.parse_args()

packages = notices['web_packages']('vite.embed.config.ts')
lock = json.loads((plugin / 'package-lock.json').read_text(encoding='utf-8'))['packages']
# dist/host.js.map also lists these development packages in the self-contained host.
# The app loads clsx, tooltip and other UI helpers from bb's runtime, not the embed.
host = {'@get-bb/plugin-sdk', 'cross-spawn', 'isexe', 'path-key', 'shebang-command',
        'shebang-regex', 'which'}
paths = {path for path, metadata in lock.items()
         if path and not metadata.get('dev') and not metadata.get('devOptional')}
paths.update(f'node_modules/{name}' for name in host)
for path in paths:
    directory = plugin / path
    package = json.loads((directory / 'package.json').read_text(encoding='utf-8'))
    name, version = package['name'], package['version']
    if lock[path]['version'] != version or not path.endswith(f'node_modules/{name}'):
        raise SystemExit(f'Installed package does not match integrations/bb/package-lock.json: {path}')
    packages[f'{name} {version}'].add(directory)

output = ['# Third-party notices\n\nLicence texts for production npm dependencies, the host bundle and the embedded view. Regenerate with `python3 integrations/bb/scripts/generate-bb-notices.py` after installing both packages.\n']
for name, directories in sorted(packages.items()):
    texts = {}
    for directory in sorted(directories):
        files = notices['licence_files'](directory)
        if not files:
            raise SystemExit(f'Missing licence text: {name}')
        for file in files:
            texts[notices['licence_text'](file)] = None
    output.append(f'\n## {name}\n')
    for text in texts:
        output.append('\n' + notices['block'](text))

path = plugin / 'THIRD_PARTY_NOTICES.md'
content = ''.join(output)
if args.check:
    if path.read_text(encoding='utf-8') != content:
        raise SystemExit(f'{path.name} is stale. Run python3 integrations/bb/scripts/generate-bb-notices.py')
else:
    path.write_text(content, encoding='utf-8')
print(f'Collected {len(packages)} dependency notices.')
