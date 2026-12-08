import test from "node:test";
import assert from "node:assert/strict";
import { G8_CURRENCIES, G8_FX_PAIRS, assessG8CurrencyCoverage } from "../src/g8-currency-coverage.mjs";

test("G8 universe produces exactly 28 unique unordered currency pairs", () => {
  assert.equal(G8_CURRENCIES.length, 8);
  assert.equal(G8_FX_PAIRS.length, 28);
  assert.equal(new Set(G8_FX_PAIRS.map(pair => pair.id)).size, 28);
  assert.equal(G8_FX_PAIRS[0].twelveDataSymbol, "USD/EUR");
});

test("missing provider credentials leave every pair not configured", () => {
  const result = assessG8CurrencyCoverage();
  assert.equal(result.status, "NOT_CONFIGURED");
  assert.equal(result.eligiblePairCount, 0);
  assert.equal(result.blockedPairCount, 28);
  assert.equal(result.pricesAvailable, false);
  assert.ok(result.pairs.every(pair => pair.status === "NOT_CONFIGURED"));
});

test("credentials alone never imply pair-level licence permission", () => {
  const result = assessG8CurrencyCoverage({ credentialsConfigured: true });
  assert.equal(result.status, "COVERAGE_BLOCKED");
  assert.equal(result.eligiblePairCount, 0);
  assert.ok(result.pairs.every(pair => pair.status === "LICENSE_REVIEW_REQUIRED"));
});

test("internal research approval is specific to each exact pair", () => {
  const grants = {
    "USD/EUR": {
      rightsState: "PERSONAL_INTERNAL_ONLY",
      seriesReviewed: true,
      seriesId: "USD/EUR",
      attributionConfigured: true,
      licenseReference: "provider-terms-reviewed-2026-12"
    }
  };
  const result = assessG8CurrencyCoverage({ credentialsConfigured: true, grants });
  assert.equal(result.eligiblePairCount, 1);
  assert.equal(result.pairs.find(pair => pair.id === "USDEUR").status, "INTERNAL_RESEARCH_ELIGIBLE");
  assert.equal(result.pairs.find(pair => pair.id === "USDJPY").status, "LICENSE_REVIEW_REQUIRED");
  assert.equal(result.pricesAvailable, false);
});

test("a pair's approval cannot be reused for another pair or redistribution", () => {
  const grants = {
    "USD/EUR": {
      rightsState: "PERSONAL_INTERNAL_ONLY",
      seriesReviewed: true,
      seriesId: "USD/EUR",
      attributionConfigured: true,
      licenseReference: "provider-terms-reviewed-2026-12"
    }
  };
  const result = assessG8CurrencyCoverage({ credentialsConfigured: true, grants, useCase: "redistribution" });
  assert.equal(result.eligiblePairCount, 0);
  assert.equal(result.status, "COVERAGE_BLOCKED");
});
