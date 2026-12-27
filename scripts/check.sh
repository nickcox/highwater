#!/usr/bin/env bash
# Reproducible noninteractive checks, with optional browser/performance validation.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
FULL=0
RUST_CHECKS=1
for argument in "$@"; do
  case "$argument" in
    --full) FULL=1 ;;
    # For CI, whose rust job already runs rustfmt, clippy and the Rust tests.
    --skip-rust-checks) RUST_CHECKS=0 ;;
    *) printf 'Usage: scripts/check.sh [--full] [--skip-rust-checks]\n' >&2; exit 2 ;;
  esac
done
# Bash's time keyword reports elapsed time even when the command fails.
step() {
  local TIMEFORMAT="[check] %3lR  $*"
  time "$@"
}
step scripts/npm-install.sh web
# Build the frontend before starting Cargo so rust-embed sees the current files.
step scripts/build-web.sh
export HIGHWATER_FRONTEND_BUILT=1
rust_checks() {
  if (( RUST_CHECKS )); then
    step cargo fmt --check
    step cargo clippy --all-targets --locked -- -D warnings
    step cargo test --all-targets --locked
  fi
  step scripts/check-contract.sh
}
frontend_checks() {
  step scripts/check-embed.sh
  step python3 scripts/generate-third-party-notices.py --check
  step node --test scripts/npm-dependency-report.test.mjs
  step npm --prefix web run format:check
  step npm --prefix web run check
  step npm --prefix web run test
  if (( FULL )); then
    step npm --prefix web run test:browser:install -- --with-deps
    step npm --prefix web run test:browser
  fi
}

mkdir -p target
logs=$(mktemp -d target/check.XXXXXX)
trap 'rm -rf "$logs"' EXIT
# Cargo locks the debug and release profiles separately, so both can use target/.
# The command group keeps Bash 5.3 from skipping the timing line.
{ step cargo build --release --locked; } >"$logs/release" 2>&1 &
release_pid=$!
rust_checks >"$logs/rust" 2>&1 &
rust_pid=$!
python_pids=()
for group in 1 2 3; do
  { step python3 scripts/check-python.py "$group"; } >"$logs/python-$group" 2>&1 &
  python_pids[group]=$!
done
frontend_checks &
frontend_pid=$!

frontend_status=0; wait "$frontend_pid" || frontend_status=$?
rust_status=0; wait "$rust_pid" || rust_status=$?

# The Playwright runs share an output directory, so run the smoke tests after the mocked tests.
debug_status=0
if (( FULL && frontend_status == 0 && rust_status == 0 )); then
  step env HIGHWATER_BROWSER_BUILD_PROFILE=debug python3 scripts/browser-smoke.py all || debug_status=$?
fi

release_status=0; wait "$release_pid" || release_status=$?
# Defer failure until every Python group has finished, even if a smoke test fails.
smoke_status=0
if (( FULL && frontend_status == 0 && rust_status == 0 && debug_status == 0 && release_status == 0 )); then
  step env HIGHWATER_WEB_CHECKED=1 scripts/check-bb-plugin.sh || smoke_status=$?
  if (( smoke_status == 0 )); then
    step env HIGHWATER_BROWSER_BUILD_PROFILE=release python3 scripts/browser-smoke.py all || smoke_status=$?
  fi
fi

python_status=()
for group in "${!python_pids[@]}"; do
  python_status[group]=0
  wait "${python_pids[group]}" || python_status[group]=$?
done
cat "$logs/rust" "$logs/release" "$logs"/python-*
for status in "$rust_status" "$frontend_status" "$release_status" "$debug_status" "$smoke_status" "${python_status[@]}"; do
  if (( status != 0 )); then exit "$status"; fi
done

if (( FULL )); then
  step scripts/benchmark-context-river.sh large
  step python3 scripts/benchmark-opencode.py --full --routine
fi
