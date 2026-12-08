"use strict";
const MIN_PAIRED_RETURNS = 30;
const RETURN_CONVENTION = "simple_close_to_close";
function validTimestamp(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return false;
  const datePart = value.slice(0, 10);
  const dayStart = Date.parse(datePart + "T00:00:00.000Z");
  return Number.isFinite(dayStart) && new Date(dayStart).toISOString().slice(0, 10) === datePart && Number.isFinite(Date.parse(value));
}
function validateSeries(series, options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options)) return { valid:false, status:"invalid_options", reason:"Validation options must be an object" };
  if (options.now !== undefined && !Number.isFinite(options.now)) return { valid:false, status:"invalid_reference_time", reason:"Reference time must be a finite timestamp" };
  if (options.maxAgeMs !== undefined && (!Number.isFinite(options.maxAgeMs) || options.maxAgeMs <= 0)) return { valid:false, status:"invalid_freshness_limit", reason:"Freshness limit must be a positive finite duration" };
  if (!series || typeof series !== "object") return { valid:false, status:"unavailable", reason:"Series missing" };
  const cleanText = (value, maxLength) => typeof value === "string" && value.length > 0 && value.length <= maxLength && value === value.trim() && !/[\u0000-\u001f\u007f-\u009f]/.test(value);
  if (!cleanText(series.instrument, 40) || !cleanText(series.source, 120) || !cleanText(series.sourceUrl, 2048) || !cleanText(series.timeframe, 32)) return { valid:false, status:"invalid_data", reason:"Instrument, source, source URL and timeframe must be canonical bounded text values" };
  let sourceUrl;
  try { sourceUrl = new URL(series.sourceUrl); } catch { return { valid:false, status:"invalid_data", reason:"Source URL must be a valid HTTP(S) URL" }; }
  if (!["http:", "https:"].includes(sourceUrl.protocol)) return { valid:false, status:"invalid_data", reason:"Source URL must be a valid HTTP(S) URL" };
  if (sourceUrl.username || sourceUrl.password || [...sourceUrl.searchParams.keys()].some(key => /^(?:api[_-]?key|access[_-]?token|auth(?:orization)?|token|password|passwd|secret)$/i.test(key))) return { valid:false, status:"invalid_data", reason:"Source URL must not contain credentials or secret-bearing query parameters" };
  if (series.licenseStatus !== "permitted") return { valid:false, status:"blocked", reason:"Redistribution permission is not confirmed" };
  if (!series.timeframe || series.returnConvention !== RETURN_CONVENTION) return { valid:false, status:"blocked", reason:"A shared timeframe and declared simple-return convention are required" };
  if (!Array.isArray(series.observations) || series.observations.length < MIN_PAIRED_RETURNS + 1) return { valid:false, status:"insufficient_history", reason:"At least 31 closes are required for 30 returns" };
  let previous = -Infinity;
  for (const point of series.observations) {
    if (!point || !validTimestamp(point.timestamp) || !Number.isFinite(point.close) || point.close <= 0) return { valid:false, status:"invalid_data", reason:"Every close needs a valid timestamp and positive finite value" };
    const time = Date.parse(point.timestamp);
    if (time <= previous) return { valid:false, status:"invalid_data", reason:"Timestamps must be strictly increasing and unique" };
    previous = time;
  }
  const now = options.now === undefined ? Date.now() : options.now;
  const maxAgeMs = options.maxAgeMs === undefined ? 48 * 60 * 60 * 1000 : options.maxAgeMs;
  const age = now - previous;
  if (age < 0) return { valid:false, status:"invalid_time", reason:"Latest observation is in the future" };
  if (age > maxAgeMs) return { valid:false, status:"stale", reason:"Latest observation exceeds the configured freshness limit" };
  return { valid:true, status:"ready", observations:series.observations.length, returns:series.observations.length - 1 };
}
function assessAlignment(seriesList, options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options)) return { available:false, status:"invalid_options", reason:"Alignment options must be an object" };
  if (!Array.isArray(seriesList) || seriesList.length < 2) return { available:false, status:"insufficient_markets", reason:"At least two validated markets are required" };
  const checks = seriesList.map(series => validateSeries(series, options));
  const failed = checks.findIndex(check => !check.valid);
  if (failed !== -1) {
    const instrument = seriesList[failed] && typeof seriesList[failed].instrument === "string" && seriesList[failed].instrument.trim() ? seriesList[failed].instrument : "Series " + (failed + 1);
    return { available:false, status:checks[failed].status, reason:instrument + ": " + checks[failed].reason };
  }
  const instruments = seriesList.map(series => series.instrument.trim());
  if (new Set(instruments).size !== instruments.length) return { available:false, status:"duplicate_instruments", reason:"Each aligned market must have a unique instrument identifier" };
  const timeframe = seriesList[0].timeframe;
  if (seriesList.some(series => series.timeframe !== timeframe || series.returnConvention !== RETURN_CONVENTION)) return { available:false, status:"incompatible_series", reason:"All markets must use the same timeframe and return convention" };
  const sets = seriesList.map(series => new Set(series.observations.map(point => point.timestamp)));
  const common = [...sets[0]].filter(timestamp => sets.every(set => set.has(timestamp))).sort();
  if (common.length < MIN_PAIRED_RETURNS + 1) return { available:false, status:"insufficient_overlap", reason:"At least 31 exact shared closes are required for 30 paired returns", commonCloses:common.length };
  return { available:true, status:"aligned", timeframe, commonCloses:common.length, pairedReturns:common.length - 1, returnConvention:RETURN_CONVENTION };
}
export { MIN_PAIRED_RETURNS, RETURN_CONVENTION, validateSeries, assessAlignment };
