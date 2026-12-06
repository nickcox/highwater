"""Check that notices cover every target in the release build matrix."""

import re
import runpy
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / '.github/workflows/release.yml'
GENERATOR = ROOT / 'scripts/generate-third-party-notices.py'

# Read only the block-style build matrix used by this workflow. Reject changes
# to its layout instead of silently scanning other jobs or ignoring matrix rows.
BUILD_MATRIX = re.compile(
    r'^  build:\n(?:^ {4,}[^\n]*\n)*?^    strategy:\n'
    r'(?:^ {6,}[^\n]*\n)*?^      matrix:\n(?P<body>(?:^ {8,}[^\n]*\n)+)',
    re.MULTILINE,
)
MATRIX_ROW = re.compile(r' {10}- target: ([\w-]+)\n {12}os: [\w.-]+\n')


class ReleaseTargetsTest(unittest.TestCase):
    def assert_release_targets_match(self, workflow, notices_targets):
        workflow = ''.join(
            line for line in workflow.splitlines(keepends=True)
            if line.strip() and not line.lstrip().startswith('#')
        )
        matrix = BUILD_MATRIX.search(workflow)
        self.assertIsNotNone(matrix, 'Expected jobs.build.strategy.matrix in release.yml')
        include, _, rows = matrix['body'].partition('\n')
        self.assertEqual(include, '        include:',
                         'Expected a block-style include list in the release build matrix')
        matrix_targets = MATRIX_ROW.findall(rows)
        self.assertTrue(matrix_targets and MATRIX_ROW.sub('', rows) == '',
                        'Expected each release build matrix row to contain target and os')
        self.assertEqual(len(set(notices_targets)), len(notices_targets),
                         'Duplicate target in notices generator')
        self.assertEqual(len(set(matrix_targets)), len(matrix_targets),
                         'Duplicate target in release build matrix')
        self.assertCountEqual(notices_targets, matrix_targets,
                              'Release build matrix and notices generator targets differ')

    def test_notices_targets_match_release_build_matrix(self):
        self.assert_release_targets_match(
            WORKFLOW.read_text(encoding='utf-8'), runpy.run_path(str(GENERATOR))['RELEASE_TARGETS'],
        )

    def test_rejects_release_build_matrix_drift(self):
        workflow = WORKFLOW.read_text(encoding='utf-8')
        notices_targets = runpy.run_path(str(GENERATOR))['RELEASE_TARGETS']
        row = MATRIX_ROW.search(workflow).group()
        extra_row = '          - target: test-extra-target\n            os: ubuntu-latest\n'
        for replacement, message in [
            ('', 'targets differ'),
            (row + '\n' + extra_row, 'targets differ'),
            (row + row, 'Duplicate target in release build matrix'),
        ]:
            with self.subTest(replacement=replacement), self.assertRaisesRegex(AssertionError, message):
                self.assert_release_targets_match(workflow.replace(row, replacement, 1), notices_targets)
