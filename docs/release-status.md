# Private core release status

**Current state:** private preparation only. No public release is authorized.

## Extraction rules

- Copy only individually reviewed, self-contained core source modules and their matching tests.
- Preserve a fresh Git history; do not import the private application repository's commit history.
- Do not copy Cloudflare configuration, Worker/Pages application code, D1 migrations, production identifiers, secrets, user records, logs, backups, MT5 bridge code, or proprietary SBT/decision-engine methodology.
- Do not add a license until the owner confirms the final license after provenance and dependency review.

## Required gates

- [ ] Verify source ownership and provenance for every included file.
- [ ] Verify each test runs in isolation without application files, credentials, production services, or paid-provider access.
- [ ] Review provider names, policy descriptions, and data-rights statements against current primary terms.
- [ ] Audit dependencies, copied snippets, generated code, third-party notices, and attribution requirements.
- [ ] Audit all refs, branches, tags, Git objects, LFS objects, Actions artifacts/logs, and release assets for secrets and private material.
- [ ] Run secret scanning against the staged repository and its complete new history.
- [ ] Review package metadata, CI permissions, workflows, security policy, and contribution documentation.
- [ ] Obtain explicit owner approval before changing repository visibility or publishing a release.

## License decision

No license is present. Apache-2.0 is the current recommendation for a permissive core library with express patent provisions, but it is not selected. AGPL-3.0 remains an alternative if reciprocal network-use obligations are desired. Obtain legal review before final selection.

## Audit limitation

A clean scan of selected files is not a complete history or repository security audit. Until the full audit is complete, this repository must remain private.
