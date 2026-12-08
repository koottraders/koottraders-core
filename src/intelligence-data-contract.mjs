export function classifyObservationFreshness(period, now = Date.now(), maxAgeDays) {
  if (!Number.isFinite(now)) {
    return { status: "unavailable", age_days: null, reason: "Freshness reference time is missing or invalid." };
  }
  if (!Number.isFinite(maxAgeDays) || maxAgeDays < 0) {
    return { status: "unavailable", age_days: null, reason: "A non-negative freshness limit is required." };
  }
  if (typeof period !== "string") {
    return { status: "unavailable", age_days: null, reason: "Observation period is missing or invalid." };
  }
  const periodMatch = period.match(/^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/i);
  const datePart = periodMatch?.[1];
  const dateStart = datePart ? Date.parse(datePart + "T00:00:00.000Z") : NaN;
  if (!datePart || !Number.isFinite(dateStart) || new Date(dateStart).toISOString().slice(0, 10) !== datePart || !Number.isFinite(Date.parse(period))) {
    return { status: "unavailable", age_days: null, reason: "Observation period is invalid." };
  }
  const observed = Date.parse(datePart + "T00:00:00.000Z");
  const reference = new Date(now);
  const today = Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth(), reference.getUTCDate());
  const ageDays = Math.floor((today - observed) / 86400000);
  if (ageDays < 0) return { status: "invalid_time", age_days: ageDays, reason: "Observation period is in the future." };
  return { status: ageDays > maxAgeDays ? "stale" : "fresh", age_days: ageDays, reason: null };
}

export function makeSourceObservation({ value, unit, source, sourceUrl, seriesId, observationPeriod, retrievedAt, frequency, maxAgeDays, metadata = {} }, now = Date.now()) {
  if (!Number.isFinite(value)) throw new TypeError("Observation value must be finite.");
  if (typeof source !== "string" || !source.trim() || typeof seriesId !== "string" || !seriesId.trim() || typeof frequency !== "string" || !frequency.trim()) {
    throw new TypeError("Observation source metadata is incomplete.");
  }
  let parsedUrl;
  try { parsedUrl = new URL(sourceUrl); } catch { throw new TypeError("Observation source URL must be a valid HTTP(S) URL."); }
  if (!["http:", "https:"].includes(parsedUrl.protocol)) throw new TypeError("Observation source URL must be a valid HTTP(S) URL.");
  const retrievalDate = typeof retrievedAt === "string" ? retrievedAt.slice(0, 10) : "";
  const retrievalDateValue = /^\d{4}-\d{2}-\d{2}$/.test(retrievalDate) ? Date.parse(retrievalDate + "T00:00:00.000Z") : NaN;
  const retrievalTimestampValid = typeof retrievedAt === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(retrievedAt) &&
    Number.isFinite(retrievalDateValue) &&
    new Date(retrievalDateValue).toISOString().slice(0, 10) === retrievalDate &&
    Number.isFinite(Date.parse(retrievedAt));
  if (!retrievalTimestampValid) throw new TypeError("Observation retrieval timestamp must be a valid timezone-aware ISO 8601 timestamp.");
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) throw new TypeError("Observation metadata must be an object.");
  const freshness = classifyObservationFreshness(observationPeriod, now, maxAgeDays);
  return {
    ...metadata,
    value,
    unit: unit || null,
    source,
    source_url: parsedUrl.href,
    series_id: seriesId,
    observation_period: observationPeriod || null,
    published_at: null,
    publication_time_status: "not_supplied_by_source",
    retrieved_at: retrievedAt,
    frequency,
    max_age_days: maxAgeDays,
    freshness_status: freshness.status,
    age_days: freshness.age_days,
    freshness_reason: freshness.reason
  };
}

export function summarizeSource(id, label, observations, error = null) {
  const values = Array.isArray(observations) ? observations : [];
  const fresh = values.filter(item => item.freshness_status === "fresh").length;
  const stale = values.filter(item => item.freshness_status === "stale").length;
  const groups = new Map();
  for (const item of values) {
    const key = [item.metric_id || item.series_id || "unknown", item.market || ""].join("::");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const series = [...groups.entries()].map(([key, rows]) => {
    const ordered = [...rows].sort((a, b) => String(a.observation_period || "").localeCompare(String(b.observation_period || "")));
    const latest = ordered[ordered.length - 1];
    return {
      id: key,
      metric_id: latest?.metric_id || null,
      series_id: latest?.series_id || null,
      market: latest?.market || null,
      observation_count: rows.length,
      fresh_count: rows.filter(item => item.freshness_status === "fresh").length,
      stale_count: rows.filter(item => item.freshness_status === "stale").length,
      latest_observation_period: latest?.observation_period || null,
      latest_age_days: latest?.age_days ?? null,
      latest_freshness_status: latest?.freshness_status || "unavailable",
      status: latest?.freshness_status === "fresh" ? "connected" : "stale"
    };
  }).sort((a, b) => String(a.metric_id || a.series_id || a.market).localeCompare(String(b.metric_id || b.series_id || b.market)));
  const freshSeries = series.filter(item => item.status === "connected").length;
  const status = !values.length ? "unavailable"
    : freshSeries === series.length && !error ? "connected"
    : freshSeries > 0 ? "partial" : "stale";
  const archiveStatus = !values.length ? "unavailable"
    : fresh === values.length ? "complete"
    : fresh > 0 ? "partial" : "stale";
  return {
    id, label, status,
    observation_count: values.length,
    fresh_count: fresh,
    stale_count: stale,
    series_count: series.length,
    fresh_series_count: freshSeries,
    stale_series_count: series.length - freshSeries,
    latest_observation_period: series.map(item => item.latest_observation_period).filter(Boolean).sort().at(-1) || null,
    archive_status: archiveStatus,
    series,
    error: error || null
  };
}
