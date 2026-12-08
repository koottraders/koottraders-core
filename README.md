# KOOTTRADERS Core

Standalone market-data and trading-intelligence contracts plus descriptive calculations extracted for independent reuse. The initial core includes provider-identification and entitlement metadata, but no network clients or provider credentials.

> **Release status: private preparation.** This repository is not yet approved for public release. No license has been selected or added. Do not redistribute or treat this repository as an open-source release.

## Scope

The initial extraction is limited to standalone core contracts and deterministic calculations. It excludes the KOOTTRADERS application, user/account systems, Cloudflare Worker and Pages configuration, D1 migrations, production secrets and identifiers, MT5 bridge, proprietary SBT methodology, and all user or production data.

## Data and licensing

The presence of an API, endpoint, or publicly accessible dataset does not establish permission to use, display, or redistribute its data. Integrators are responsible for confirming the exact provider, series, market, territory, and use-case permissions before use.

Core calculations are descriptive and depend on the quality, completeness, synchronization, provenance, and rights of supplied inputs. They do not guarantee results, forecast prices, place orders, or provide investment advice.

## Development

Requires a supported Node.js LTS release with native ES modules and the built-in test runner.

```sh
npm test
```

## Release gate

Before public release, complete source provenance and ownership review, full history/secret audit, dependency and third-party notice review, legal review of provider references, clean-room build/test verification, and explicit owner approval. Add a license only after the owner confirms the choice.

See [docs/release-status.md](docs/release-status.md) for the current checklist.
