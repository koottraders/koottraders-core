# KOOTTRADERS Core

A standalone, reusable JavaScript core for market-data contracts and explainable trading-intelligence primitives.

**Status:** public early-stage open-source preview. The repository is intentionally separate from the private KOOTTRADERS application. It is not a production trading system and does not connect to brokers or execute trades.

## Included

The initial release contains ten focused modules covering:

- Provider identity and data-entitlement review contracts
- G8 currency coverage and descriptive currency-strength calculations
- Cross-asset observation validation
- Evidence freshness, timestamp alignment, and confluence gates
- Intelligence observation and provider-history contracts
- Market analytics and correlation contracts
- OHLC normalization and synchronization contracts

The package has no external runtime dependencies. It uses native JavaScript ES modules and Node's built-in test runner.

## Requirements and tests

- Node.js 22 or later

```sh
npm test
```

The CI workflow runs the test suite on pushes and pull requests. The current published source should be treated as an early-stage preview; check the Actions status for the latest test result.

## Data rights and safety

An accessible API or public dataset does not automatically grant permission to use, display, store, or redistribute its data. Integrators must independently confirm the exact provider, instrument/series, territory, and intended use rights before connecting any data source.

Provider entitlement defaults are fail-closed and require review where rights are not established. Do not treat successful connectivity as permission.

Calculations are descriptive, depend on the quality and alignment of supplied inputs, and do not guarantee outcomes, forecast prices, place orders, or constitute investment advice.

## Scope boundaries

This repository does not include the KOOTTRADERS application, production infrastructure, Cloudflare configuration, D1 migrations, account or user data, credentials, MT5 bridge, broker execution, or the application's proprietary SBT methodology and decision engine.

## Security

Please do not report vulnerabilities, credentials, or personal information in public issues. Follow [SECURITY.md](SECURITY.md) for responsible reporting guidance.

## Contributions

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution expectations.

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
