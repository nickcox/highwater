"""Exercise the production module classifier with synthetic Vite build output."""

import importlib.util
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / 'generate-third-party-notices.py'
SPEC = importlib.util.spec_from_file_location('generate_third_party_notices', SCRIPT)
NOTICES = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(NOTICES)


class WebModuleIdsTest(unittest.TestCase):
    def setUp(self):
        self.web = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.vite = self.web / 'node_modules' / 'vite'
        self.vite.mkdir(parents=True)
        (self.vite / 'package.json').write_text('{"exports":"./index.mjs"}', encoding='utf-8')

    def classify(self, *module_ids):
        build_result = {'output': [{'modules': dict.fromkeys(module_ids, {})}]}
        (self.vite / 'index.mjs').write_text(
            f'export const build = async () => ({json.dumps(build_result)});\n'
            "export const normalizePath = (path) => path.replaceAll('\\\\', '/');\n",
            encoding='utf-8',
        )
        return subprocess.run(
            ['node', '--input-type=module', '-e', NOTICES.WEB_MODULE_IDS],
            cwd=self.web, capture_output=True, encoding='utf-8',
        )

    def test_attributes_each_known_vite_runtime_module(self):
        for helper in ('dynamic-import-helper', 'modulepreload-polyfill', 'preload-helper', 'wasm-helper'):
            with self.subTest(helper=helper):
                result = self.classify(f'\0vite/{helper}.js')
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(json.loads(result.stdout), ['node_modules/rolldown', 'node_modules/vite'])

    def test_rejects_unknown_internal_modules(self):
        for module_id in ('\0rolldown/runtime.js', '\0vite/new-helper.js'):
            with self.subTest(module_id=module_id):
                result = self.classify(module_id)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(f'Unrecognised bundler module ID {json.dumps(module_id)}', result.stderr)
                self.assertIn('Check its source and licence, then update the attribution', result.stderr)

    def test_handles_project_sources_and_dependencies(self):
        root = self.web.as_posix()
        result = self.classify(
            f'{root}/index.html', f'{root}/src/main.ts', f'{root}/node_modules/example/index.js',
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout), ['node_modules/example'])
