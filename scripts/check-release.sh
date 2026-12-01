#!/usr/bin/env bash
# The checks to pass before tagging vX.Y.Z. See "Releases" in docs/development.md.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
if [[ $# -ne 0 ]]; then
  printf 'Usage: scripts/check-release.sh\n' >&2
  exit 2
fi
step() {
  local TIMEFORMAT="[release] %3lR  $*"
  time "$@"
}
if ! command -v cargo >/dev/null; then
  printf 'cargo is not on PATH. With rustup, add ~/.cargo/bin to PATH.\n' >&2
  exit 1
fi
if [[ -n "$(git status --porcelain)" ]]; then
  printf 'The working tree has changes. Release from a clean checkout of the commit to tag.\n' >&2
  exit 1
fi
step python3 integrations/bb/scripts/check-bb-release.py
step scripts/check.sh --full
# The full check rebuilds web/dist and the bb plugin's embed module. Both are committed, and
# the release ships them as committed, so a rebuild that changes them means they were stale.
if [[ -n "$(git status --porcelain)" ]]; then
  git status --short >&2
  printf 'The checks changed tracked files. Review and commit them, then run this again.\n' >&2
  exit 1
fi
step npm --prefix integrations/bb run test:release
mkdir -p target
folder=$(mktemp -d target/release-dependencies.XXXXXX)
trap 'rm -rf "$folder"' EXIT
# The plugin installs with only its runtime dependencies, so check that they install and load.
production_dependencies() {
  cp integrations/bb/package.json integrations/bb/package-lock.json "$folder/"
  # npm ci runs from inside the folder: with --prefix, npm compares the lock file's package
  # name with the temporary folder's name and fails.
  (cd "$folder" && npm ci --omit=dev --ignore-scripts --no-audit --no-fund)
  (cd "$folder" && node --input-type=module -e '
    import { readFileSync } from "node:fs";
    const { dependencies = {} } = JSON.parse(readFileSync("package.json", "utf8"));
    for (const name of Object.keys(dependencies)) {
      await import(name);
      console.log(`${name}: loads`);
    }
  ')
}
step production_dependencies
