const TIMEFRAMES = Object.freeze({
  "1min": 60000, "5min": 300000, "15min": 900000, "30min": 1800000,
  "1h": 3600000, "2h": 7200000, "4h": 14400000, "1day": 86400000, "1week": 604800000
});
export function timeframeMilliseconds(interval) { return TIMEFRAMES[String(interval || "").toLowerCase()] ?? null; }
export function parseProviderTime(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?))?(Z|[+-]\d{2}:?\d{2})?$/i);
  if (!match) return null;
  const [, datePart, timePart, suppliedZone] = match;
  const dateStart = Date.parse(datePart + "T00:00:00.000Z");
  if (!Number.isFinite(dateStart) || new Date(dateStart).toISOString().slice(0, 10) !== datePart) return null;
  const zone = suppliedZone ? suppliedZone.replace(/([+-]\d{2})(\d{2})$/, "$1:$2") : "Z";
  const iso = datePart + "T" + (timePart || "00:00:00") + zone;
  const milliseconds = Date.parse(iso);
  return Number.isFinite(milliseconds) ? milliseconds : null;
}
export function normalizeOhlcBars(values, { interval, retrievedAt = new Date().toISOString(), now = Date.now(), source = "Twelve Data", sourceSymbol = null } = {}) {
  const intervalMs = timeframeMilliseconds(interval);
  if (!intervalMs) throw new RangeError("Unsupported OHLC interval.");
  if (!Array.isArray(values)) throw new TypeError("OHLC values must be an array.");
  if (typeof source !== "string" || !source.trim() || typeof sourceSymbol !== "string" || !sourceSymbol.trim()) throw new TypeError("OHLC source and source symbol provenance are required.");
  const receivedDate = typeof retrievedAt === "string" ? retrievedAt.slice(0, 10) : "";
  const receivedDateStart = /^\d{4}-\d{2}-\d{2}$/.test(receivedDate) ? Date.parse(receivedDate + "T00:00:00.000Z") : NaN;
  const received = typeof retrievedAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(retrievedAt) &&
    Number.isFinite(receivedDateStart) && new Date(receivedDateStart).toISOString().slice(0, 10) === receivedDate ? Date.parse(retrievedAt) : NaN;
  if (!Number.isFinite(received)) throw new TypeError("retrievedAt must be a valid timezone-aware ISO timestamp.");
  const byTime = new Map(); let rejected = 0; let forming = 0;
  for (const raw of values) {
    const start = parseProviderTime(raw?.datetime ?? raw?.time);
    const open = Number(raw?.open), high = Number(raw?.high), low = Number(raw?.low), close = Number(raw?.close);
    const volume = raw?.volume == null || raw.volume === "" ? null : Number(raw.volume);
    const validPrices = [open, high, low, close].every(Number.isFinite) && open > 0 && high > 0 && low > 0 && close > 0 &&
      high >= Math.max(open, close, low) && low <= Math.min(open, close, high);
    if (start === null || !validPrices || (volume !== null && (!Number.isFinite(volume) || volume < 0))) { rejected++; continue; }
    if (start + intervalMs > now) { forming++; continue; }
    byTime.set(start, { time: new Date(start).toISOString(), open_time_ms: start, open, high, low, close, volume,
      is_complete: true, timeframe: interval, source, source_symbol: sourceSymbol, retrieved_at: new Date(received).toISOString(), timezone: "UTC", quality_status: "valid" });
  }
  const bars = [...byTime.values()].sort((a,b) => a.open_time_ms - b.open_time_ms);
  const gaps = [];
  for (let i=1;i<bars.length;i++) {
    const delta=bars[i].open_time_ms-bars[i-1].open_time_ms;
    if (delta>intervalMs) gaps.push({ from:bars[i-1].time, to:bars[i].time, missing_intervals:Math.max(0,Math.round(delta/intervalMs)-1) });
  }
  return { bars, quality: { received_count:values.length, completed_count:bars.length, forming_excluded_count:forming,
    rejected_count:rejected, duplicate_count:Math.max(0,values.length-rejected-forming-byTime.size), gap_count:gaps.length, gaps } };
}
