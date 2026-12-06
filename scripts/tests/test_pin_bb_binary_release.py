"""Exercise pinning's archive reader without downloading or writing a release pin."""

import importlib.util
import io
import stat
import tarfile
import unittest
import warnings
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location(
    'pin_bb_binary_release', ROOT / 'integrations/bb/scripts/pin-bb-binary-release.py'
)
PIN = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PIN)


def archive_bytes(format, files):
    output = io.BytesIO()
    if format == 'zip':
        with zipfile.ZipFile(output, 'w') as archive:
            for name, data in files:
                entry = zipfile.ZipInfo(name)
                if data is None:
                    entry.create_system = 3
                    entry.external_attr = (stat.S_IFLNK | 0o777) << 16
                archive.writestr(entry, data if data is not None else '../escape')
    else:
        with tarfile.open(fileobj=output, mode='w:gz') as archive:
            for name, data in files:
                entry = tarfile.TarInfo(name)
                if data is None:
                    entry.type = tarfile.SYMTYPE
                    entry.linkname = '../escape'
                    archive.addfile(entry)
                elif name.endswith('/'):
                    entry.type = tarfile.DIRTYPE
                    archive.addfile(entry)
                else:
                    entry.size = len(data)
                    archive.addfile(entry, io.BytesIO(data))
    return output.getvalue()


class ReleaseArchiveTest(unittest.TestCase):
    def fixtures(self):
        for format, executable in [('tar.gz', 'highwater'), ('zip', 'highwater.exe')]:
            files = [
                ('root/', b''),
                (f'root/{executable}', b'binary'),
                ('root/LICENSE', b'licence'),
                ('root/README.md', b'readme'),
                ('root/CHANGELOG.md', b'changelog'),
            ]
            yield format, executable, files

    def test_accepts_releases_with_and_without_notices(self):
        for format, executable, files in self.fixtures():
            for optional in [[], [('root/THIRD_PARTY_NOTICES.md', b'notices')]]:
                with self.subTest(format=format, notices=bool(optional)):
                    self.assertEqual(
                        PIN.read_release_archive(
                            archive_bytes(format, files + optional), format, 'root', executable
                        ),
                        (b'binary', b'licence'),
                    )

    def test_rejects_unexpected_members(self):
        for format, executable, files in self.fixtures():
            for extra in [
                ('root/unexpected.md', b'other'),
                ('root/other/THIRD_PARTY_NOTICES.md', b'notices'),
                ('root/other/', b''),
                ('root/THIRD_PARTY_NOTICES.md', None),
                ('root/LICENSE', b'duplicate'),
            ]:
                with self.subTest(format=format, extra=extra), warnings.catch_warnings():
                    warnings.filterwarnings('ignore', message='Duplicate name: .*', category=UserWarning)
                    with self.assertRaises(ValueError):
                        PIN.read_release_archive(
                            archive_bytes(format, files + [extra]), format, 'root', executable
                        )

    def test_notices_do_not_replace_required_files(self):
        for format, executable, files in self.fixtures():
            with self.subTest(format=format), self.assertRaisesRegex(ValueError, 'missing'):
                PIN.read_release_archive(
                    archive_bytes(format, files[:-1] + [('root/THIRD_PARTY_NOTICES.md', b'notices')]),
                    format, 'root', executable,
                )


if __name__ == '__main__':
    unittest.main()
