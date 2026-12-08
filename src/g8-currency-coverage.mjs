import { assessSeriesEntitlement } from "./data-provider-entitlement-contract.mjs";

export const G8_CURRENCIES = Object.freeze(["USD", "EUR", "JPY", "GBP", "CHF", "CAD", "AUD", "NZD"]);
export const G8_FX_PAIRS = Object.freeze(G8_CURRENCIES.flatMap((base, index) =>
  G8_CURRENCIES.slice(index + 1).map(quote => Object.freeze({
    id: base + quote,
    base,
    quote,
    twelveDataSymbol: base + "/" + quote
  }))
));

/**
 * Reports provider and licensing coverage only. It never fetches or fabricates prices.
 * grants must be keyed by the exact provider series symbol to prevent rights being
 * accidentally inherited by a different pair.
 */
export function assessG8CurrencyCoverage({
  providerId = "twelve_data",
  credentialsConfigured = false,
  grants = {},
  useCase = "internal_research"
} = {}) {
  const pairs = G8_FX_PAIRS.map(pair => {
    if (!credentialsConfigured) {
      return { ...pair, providerId, status: "NOT_CONFIGURED", eligible: false, reasons: ["provider_credentials_not_configured"] };
    }
    const grant = grants[pair.twelveDataSymbol] || {};
    const entitlement = assessSeriesEntitlement(providerId, pair.twelveDataSymbol, {
      ...grant,
      seriesId: grant.seriesId
    }, useCase);
    return {
      ...pair,
      providerId,
      status: entitlement.eligible
        ? useCase === "commercial_display" ? "COMMERCIAL_DISPLAY_ELIGIBLE" : useCase === "redistribution" ? "REDISTRIBUTION_ELIGIBLE" : "INTERNAL_RESEARCH_ELIGIBLE"
        : "LICENSE_REVIEW_REQUIRED",
      eligible: entitlement.eligible,
      rightsState: entitlement.state,
      reasons: entitlement.reasons
    };
  });
  const eligibleCount = pairs.filter(pair => pair.eligible).length;
  return {
    status: eligibleCount === pairs.length ? "COVERAGE_ELIGIBLE" : credentialsConfigured ? "COVERAGE_BLOCKED" : "NOT_CONFIGURED",
    providerId,
    useCase,
    currencyCount: G8_CURRENCIES.length,
    requiredPairCount: G8_FX_PAIRS.length,
    eligiblePairCount: eligibleCount,
    blockedPairCount: pairs.length - eligibleCount,
    pricesAvailable: false,
    marketDataFetched: false,
    pairs
  };
}
