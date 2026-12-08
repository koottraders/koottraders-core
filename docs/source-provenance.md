# Source provenance (private audit record)

This repository has fresh Git history. No commit history from the private application repository has been imported.

- Source repository: `koottraders/koottraders`
- Source branch: `main`
- Source commit observed during extraction: `d52a6854e92952de64d7f96946b1ad05dd2be41b`

## Copied source modules

| Destination path | Source blob SHA |
|---|---|
| `src/data-provider-entitlement-contract.mjs` | `55c434ee1f0e40f66c79e73cfd3e965d446eb047` |
| `src/g8-currency-coverage.mjs` | `5c3a9555b589f1a5081d540a4aaac06ef2915f86` |
| `src/g8-currency-strength.mjs` | `8336f03926a6a471ec85b4614b01dfd878091b74` |
| `src/cross-asset-contract.mjs` | `2de55f796198637180b216255c77793464c580ed` |
| `src/evidence-confluence.mjs` | `b51056a8e418516edb46e0146708d48b9be3d100` |
| `src/intelligence-data-contract.mjs` | `11ab9ecd9c9ed46efd350d7624114c0648091b30` |
| `src/intelligence-provider-history.mjs` | `98151063ca62f8a6828075b2170f909e76eb68a2` |
| `src/market-analytics-contract.mjs` | `3cf49dc884aab27e549f84afa5f5c12d2f1e0085` |
| `src/ohlc-data-contract.mjs` | `02a79c595bf013c85addaa1f64001f6944b7bfa2` |
| `src/ohlc-sync-contract.mjs` | `4b4ca12254d043f0d5fac1ac017621cf82628b97` |

## Tests

All ten test files in this repository are independently authored or adapted as standalone Node tests for the extracted modules. The original application-coupled tests were not copied wholesale. The original tests used as behavioral references include the six tests listed in the first extraction plus `tests/g8-currency-strength.test.mjs`, `tests/ohlc-sync-contract.test.mjs`, and `tests/intelligence-provider-history.test.mjs`. New test fixtures are synthetic and do not contain production market data.

Source blob hashes identify the source content used; they do not prove ownership or clear third-party rights. The provider-entitlement registry is deliberately conservative, but provider names, metadata and current terms still require primary-source/legal review before any public release.
