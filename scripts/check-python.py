"""Run one of three groups from normal unittest discovery."""

import argparse
import unittest


def cases(suite):
    for test in suite:
        if isinstance(test, unittest.TestSuite):
            yield from cases(test)
        else:
            yield test


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('group', type=int, choices=(1, 2, 3))
    parser.add_argument('-v', '--verbose', action='store_true')
    args = parser.parse_args()

    loader = unittest.TestLoader()
    suite = loader.discover('scripts/tests')
    if loader.errors:
        raise SystemExit('\n'.join(loader.errors))
    # Use the same order in every process and spread the Git-heavy classes
    # across all three rather than assigning whole modules to one process.
    tests = sorted(cases(suite), key=lambda test: test.id())
    if not tests:
        parser.exit(5, 'No tests discovered in scripts/tests\n')
    group = unittest.TestSuite(tests[args.group - 1::3])
    result = unittest.TextTestRunner(verbosity=2 if args.verbose else 1).run(group)
    return 0 if result.wasSuccessful() else 1


if __name__ == '__main__':
    raise SystemExit(main())
