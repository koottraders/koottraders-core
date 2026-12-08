export function normalizeStoredBars(rows) {
  if (!Array.isArray(rows)) throw new TypeError("Stored OHLC rows must be an array.");
  return rows.map(row => ({ ...row, time: row.open_time, is_complete: row.is_complete === 1 || row.is_complete === true, timeframe: row.timeframe }));
}
export function summarizeStoredBarGaps(bars, intervalMs) {
  if (!Array.isArray(bars)) throw new TypeError("Stored bars must be an array.");
  if (!Number.isSafeInteger(intervalMs) || intervalMs <= 0) throw new RangeError("A positive timeframe interval is required.");
  const ordered = bars.filter(bar => Number.isSafeInteger(bar?.open_time_ms)).slice().sort((a, b) => a.open_time_ms - b.open_time_ms);
  let gapCount = 0, missingIntervalCount = 0, irregularSpacingCount = 0;
  for (let i = 1; i < ordered.length; i++) {
    const delta = ordered[i].open_time_ms - ordered[i - 1].open_time_ms;
    if (delta <= intervalMs) continue;
    gapCount++;
    if (delta % intervalMs === 0) missingIntervalCount += delta / intervalMs - 1;
    else irregularSpacingCount++;
  }
  return {scope:"stored_archive_window",candle_count:ordered.length,gap_count:gapCount,missing_interval_count:missingIntervalCount,irregular_spacing_count:irregularSpacingCount,rejected_count:null,forming_excluded_count:null,duplicate_count:null,note:"Gap counts are calculated from timestamps in this returned archive window. Original ingestion rejection, forming-bar and duplicate counts were not retained."};
}
export function alignCompletedBars(leftBars, rightBars) {
  if (!Array.isArray(leftBars) || !Array.isArray(rightBars)) throw new TypeError("Both bar series must be arrays.");
  const rightByTime = new Map();
  for (const bar of rightBars) if (bar?.is_complete === true && Number.isFinite(bar.open_time_ms)) rightByTime.set(bar.open_time_ms, bar);
  const aligned = [];
  for (const left of leftBars) {
    if (left?.is_complete !== true || !Number.isFinite(left.open_time_ms)) continue;
    const right = rightByTime.get(left.open_time_ms);
    if (right) aligned.push({open_time_ms:left.open_time_ms,time:left.time,left,right});
  }
  return aligned.sort((a, b) => a.open_time_ms - b.open_time_ms);
}
export function assertSingleSeriesProvenance(bars) {
  if (!Array.isArray(bars)) throw new TypeError("Bars must be an array.");
  const keys = new Set(bars.map(bar => [bar?.source,bar?.source_symbol,bar?.timezone,bar?.timeframe].join("|")));
  if (keys.size > 1) throw new Error("Mixed source, symbol, timezone or timeframe series are not allowed.");
  return true;
}
