# Private core release status

**Current state:** private preparation only. No public release is authorized.

## Current staged scope

Ten standalone modules are staged with ten focused Node test files:
- Provider entitlement contract (provider policy defaults fail closed to review required)
- G8 currency coverage and descriptive G8 currency strength
- Cross-asset validation and exact timestamp alignment
- Evidence confluence/freshness gates (scoring remains locked; no directional conclusion)
- Intelligence observation contracts and ECB CSV history parsing
- Rolling market correlation, OHLC normalization and stored OHLC synchronization

The package has no runtime dependencies. CI uses Node's built-in test runner. The package remains marked private and has no license.

## Exclusions

- KOOTTRADERS application UI and shell
- Worker/Pages runtime, Cloudflare configs, D1 migrations and production identifiers
- Auth, accounts, user records, journal, communications and KOOTMEET
- MT5 bridge or broker execution paths
- Proprietary SBT methodology and application-specific decision engine
- Production data, logs, backups, tokens, credentials or environment files

## Required gates

- [x] Fresh-history core repository; no application Git history imported.
- [x] Exact source blob hashes recorded for copied source modules.
- [x] Targeted static pattern scan completed for staged source and test files; findings and limitations documented in [original-repository-audit-scope.md](original-repository-audit-scope.md).
- [x] Focused self-contained Node tests and minimal CI workflow.
- [x] Provider entitlement defaults fail closed; API availability does not imply rights.
- [ ] Verify source ownership and provenance for every included file and authored test.
- [ ] Review provider names and current primary-source terms; obtain legal review where required.
- [ ] Review dependencies, copied snippets, generated code, third-party notices and attribution requirements.
- [ ] Audit every original repository branch, tag, Git object, LFS object, Actions artifact/log and release asset for secrets/private material (source currently has 349 branches and 543 default-branch commits).
- [ ] Run Gitleaks/TruffleHog or equivalent against a full clone of the original repository and the staged repository's complete history.
- [x] Add package entrypoint, SECURITY.md, CONTRIBUTING.md, Dependabot and minimal CI.
- [ ] Review package metadata, CI permissions, workflows, security policy and contribution documentation; enable branch protection/rulesets before public release.
- [ ] Obtain explicit owner approval before changing visibility or publishing a release.

## License decision

No license is present. Apache-2.0 is the current recommendation for a permissive core library with express patent provisions, but it is not selected. AGPL-3.0 remains an alternative if reciprocal network-use obligations are desired. Obtain legal review before final selection.

## Audit limitation

A clean scan of selected files and passing tests are not a complete repository security/history audit. The original repository contains many active and historical branches. The GitHub connector cannot provide a full local clone or execute a complete-history secret scanner. Until a full clone-based audit is performed and reviewed, this repository must remain private.
