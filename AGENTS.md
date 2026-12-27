# Agent instructions

## Before merging into main

Run `scripts/check.sh --full` on the branch before merging it into `main`, and merge only if it passes. CI runs the same checks after the push, so a failure there means something reached `main` unchecked.

If a check fails, fix it on the branch. Do not skip a check or mark a test as skipped to get a passing run without saying so.

[docs/development.md](docs/development.md#checks) describes what the checks cover and how CI runs them.

## Releases

Follow [the release steps](docs/development.md#releases). A successful `scripts/check-release.sh` on the final release commit satisfies the local full check above. Check the plugin pin commit separately.

For each commit, wait for all applicable GitHub jobs on the exact SHA before fast-forwarding `main` and again on `main` before tagging. Report failures confined to macOS jobs without blocking the release. All other applicable jobs and all local checks must pass. Unexpectedly missing, pending, skipped or cancelled jobs still block the release.

When the Nix path filter applies, require Linux success and check **Log macOS Nix selection** for that exact SHA separately on the branch and on `main`. Only macOS Nix is not applicable when that run explicitly confirms Intel mode and intentional omission. Never infer Intel mode from a missing job.

Do not push a release branch, fast-forward `main` for a release, create or push tags, publish or edit a release, or submit a marketplace entry without the maintainer's approval.
