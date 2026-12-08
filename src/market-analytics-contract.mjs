import { timeframeMilliseconds } from "./ohlc-data-contract.mjs";

function validateSeries(bars, label) {
  if (!Array.isArray(bars) || bars.length < 2) throw new TypeError(`${label} needs at least two bars.`);
  const first = bars[0];
  const signature = [first.source, first.source_symbol, first.timeframe, first.timezone].join("|");
  if (!first.source || !first.source_symbol || !first.timeframe || first.timezone !== "UTC") throw new Error(`${label} is missing source, symbol, timeframe or UTC provenance.`);
  for (let i = 0; i < bars.length; i++) {
    const bar = bars[i];
    if (bar?.is_complete !== true || !Number.isSafeInteger(bar.open_time_ms) || !Number.isFinite(bar.close) || bar.close <= 0) throw new Error(`${label} contains an incomplete or invalid bar.`);
    if (typeof bar.time !== "string" || Date.parse(bar.time) !== bar.open_time_ms || new Date(bar.open_time_ms).toISOString() !== bar.time) throw new Error(`${label} contains inconsistent UTC timestamp metadata.`);
    if ([bar.source, bar.source_symbol, bar.timeframe, bar.timezone].join("|") !== signature) throw new Error(`${label} contains mixed provenance or timeframe.`);
    if (i && bar.open_time_ms <= bars[i - 1].open_time_ms) throw new Error(`${label} must be strictly chronological without duplicate timestamps.`);
  }
  const intervalMs = timeframeMilliseconds(first.timeframe);
  if (!intervalMs) throw new Error("Unsupported timeframe.");
  return { intervalMs, signature, timeframe: first.timeframe };
}
function mean(values) { return values.reduce((sum, value) => sum + value, 0) / values.length; }
function pearson(left, right) {
  const lm = mean(left), rm = mean(right);
  let numerator = 0, l2 = 0, r2 = 0;
  for (let i = 0; i < left.length; i++) { const a = left[i] - lm, b = right[i] - rm; numerator += a * b; l2 += a * a; r2 += b * b; }
  const denominator = Math.sqrt(l2 * r2);
  return denominator === 0 ? null : Math.max(-1, Math.min(1, numerator / denominator));
}
/** Rolling Pearson correlation of simple close-to-close returns using exact shared UTC opens and adjacent, gap-free bars. */
export function rollingReturnCorrelation(leftBars, rightBars, { window = 30, minSamples = window } = {}) {
  const leftMeta = validateSeries(leftBars, "Left series"), rightMeta = validateSeries(rightBars, "Right series");
  if (leftMeta.timeframe !== rightMeta.timeframe) throw new Error("Correlation requires matching timeframes; aggregate each market series with an explicit session calendar first.");
  if (leftMeta.signature === rightMeta.signature) throw new Error("Correlation requires two distinct source-symbol series.");
  if (!Number.isInteger(window) || window < 30) throw new RangeError("window must be an integer of at least 30 paired returns.");
  if (!Number.isInteger(minSamples) || minSamples < 30 || minSamples > window) throw new RangeError("minSamples must be between 30 and window.");
  const rightByTime = new Map(rightBars.map(bar => [bar.open_time_ms, bar]));
  const shared = leftBars.filter(bar => rightByTime.has(bar.open_time_ms)), pairs = [];
  for (let i = 1; i < shared.length; i++) {
    const previousLeft = shared[i - 1], currentLeft = shared[i];
    const previousRight = rightByTime.get(previousLeft.open_time_ms), currentRight = rightByTime.get(currentLeft.open_time_ms);
    if (currentLeft.open_time_ms - previousLeft.open_time_ms !== leftMeta.intervalMs || currentRight.open_time_ms - previousRight.open_time_ms !== rightMeta.intervalMs) continue;
    pairs.push({ time: currentLeft.time, open_time_ms: currentLeft.open_time_ms, left_return: currentLeft.close / previousLeft.close - 1, right_return: currentRight.close / previousRight.close - 1 });
  }
  const values = pairs.map((_, end) => {
    const sample = pairs.slice(Math.max(0, end - window + 1), end + 1);
    return { time: pairs[end].time, open_time_ms: pairs[end].open_time_ms, correlation: sample.length >= minSamples ? pearson(sample.map(x => x.left_return), sample.map(x => x.right_return)) : null, sample_count: sample.length };
  });
  return { metric: "rolling_pearson_correlation_of_simple_returns", timeframe: leftMeta.timeframe, window_returns: window, min_samples: minSamples,
    left: { source: leftBars[0].source, symbol: leftBars[0].source_symbol }, right: { source: rightBars[0].source, symbol: rightBars[0].source_symbol },
    matched_candle_count: shared.length, usable_return_count: pairs.length, values };
}
