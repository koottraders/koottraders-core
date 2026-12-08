const CSV_DATE = /^\d{4}-\d{2}-\d{2}$/;
function parseCsvRow(line) {
  const cells = []; let value = "", quoted = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') { value += '"'; index++; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) { cells.push(value); value = ""; }
    else value += char;
  }
  cells.push(value); return cells;
}
export function parseEcbCsvHistory(input) {
  const lines = String(input || "").replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = parseCsvRow(lines[0]).map(value => value.trim());
  const dateIndex = headers.indexOf("TIME_PERIOD"), valueIndex = headers.indexOf("OBS_VALUE");
  if (dateIndex < 0 || valueIndex < 0) return [];
  const unique = new Map();
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const cells = parseCsvRow(line), date = String(cells[dateIndex] || "").trim(), rawValue = String(cells[valueIndex] || "").trim(), value = Number(rawValue);
    if (!CSV_DATE.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date + "T00:00:00.000Z").toISOString().slice(0, 10) !== date || rawValue === "" || !Number.isFinite(value)) continue;
    if (!unique.has(date)) unique.set(date, {date,value});
  }
  return [...unique.values()].sort((a, b) => a.date.localeCompare(b.date));
}
