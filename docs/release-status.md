# Release status

**Release stage:** early-stage public source preview for evaluation and community review. This is not a production-ready release or a security certification.

## Included scope

Ten standalone modules are included with ten focused Node test files:

- Provider entitlement contract (provider policy defaults fail closed to review required)
- G8 currency coverage and descriptive G8 currency strength
- Cross-asset validation and exact timestamp alignment
- Evidence confluence/freshness gates (scoring remains locked; no directional conclusion)
- Intelligence observation contracts and ECB CSV history parsing
- Rolling market correlation, OHLC normalization and stored OHLC synchronization

The package has no external runtime dependencies. CI uses Node's built-in test runner. The package metadata remains marked private to prevent accidental npm publication; GitHub source visibility and npm package publication are separate decisions.

## Exclusions

- KOOTTRADERS application UI and shell
- Worker/Pages runtime, Cloudflare configs, D1 migrations and production identifiers
- Auth, accounts, user records, journal, communications and KOOTMEET
- MT5 bridge or broker execution paths
- Proprietary SBT methodology and application-specific decision engine
- Production data, logs, backups, tokens, credentials or environment files

## Completed preparation

- [x] Separate core repository with fresh Git history; no application Git history imported.
- [x] Ten standalone modules and ten focused Node tests.
- [x] Package entrypoint, SECURITY.md, CONTRIBUTING.md, Dependabot and CI workflow.
- [x] Provider entitlement defaults fail closed; API availability does not imply rights.
- [x] Apache License 2.0 added for the core repository.

## Remaining review items

- [ ] Complete source ownership and provenance review for every included file and authored test.
- [ ] Review provider names and current primary-source terms; obtain legal review where required.
- [ ] Review copied snippets, generated code, third-party notices and attribution requirements.
- [ ] Complete full-history secret scanning with a full clone and a dedicated scanner; the earlier targeted scan is not a substitute.
- [ ] Review workflow permissions and repository security settings; enable branch protection/rulesets and required CI.
- [ ] Verify public-facing issue/contact and vulnerability-reporting settings.

## Security and maturity statement

The passing focused tests and earlier targeted text-pattern checks do not prove that every Git object, external artifact, dependency, provider reference, or third-party right has been fully audited. No full-history secret scan or comprehensive legal clearance is claimed here.

Do not use this package as a live trading system. It contains contracts and descriptive calculations only; it does not connect to brokers, execute trades, or provide investment advice. Integrators remain responsible for validating market-data rights, input quality, and operational safeguards.
