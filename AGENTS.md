# Agent instructions

## Before merging into main

Run `scripts/check.sh --full` on the branch before merging it into `main`, and merge only if it passes. CI runs the same checks after the push, so a failure there means something reached `main` unchecked.

If a check fails, fix it on the branch. Do not skip a check or mark a test as skipped to get a passing run without saying so.

[docs/development.md](docs/development.md#checks) describes what the checks cover and how CI runs them.

## Releases

Follow [the release steps](docs/development.md#releases). A successful `scripts/check-release.sh` on the final release commit satisfies the local full check above. Check the plugin pin commit separately.

For Highwater, wait for all applicable GitHub jobs on the exact SHA before fast-forwarding `main` and again on `main` before tagging. Two exceptions apply to Highwater only:

- Report failures confined to GitHub's macOS jobs without blocking the release.
- For a completed GitHub macOS job with conclusion `cancelled`, proceed only if GitHub attributes that job's cancellation in the required run on that SHA to a hosted runner infrastructure problem. A general capacity notice or missing logs are not enough. Report the job link and reason. The job remains applicable and did not pass.

All other applicable jobs and all local checks must pass. Unexpectedly missing, pending or skipped jobs and all other cancellations, including manual or unexplained ones, block the release.

Only a [verified bb pin](docs/development.md#check-each-release-commit) may omit the remote branch push and pre-`main` GitHub checks. Prepare it on a clean local branch with the published `vX.Y.Z` commit as its sole parent and only `integrations/bb/host/binary-release.json` changed. Independently verify the archives, provenance, licences and hashes, validate the proposed `bb/vX.Y.Z` tag and pass `scripts/check-release.sh` on that exact SHA. Get maintainer approval before fast-forwarding and pushing `main`. Every applicable `main` job for the pin SHA must pass, including macOS, before seeking separate approval to create and push the tag.

When the Nix path filter applies, require Linux success and check **Log macOS Nix selection** for that exact SHA separately on the branch and on `main`. Only macOS Nix is not applicable when that run explicitly confirms Intel mode and intentional omission. Never infer Intel mode from a missing job.

Do not push a release branch, fast-forward `main` for a release, create or push tags, publish or edit a release, or submit a marketplace entry without the maintainer's approval.
