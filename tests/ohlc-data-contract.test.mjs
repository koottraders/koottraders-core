import test from "node:test";
import assert from "node:assert/strict";
import { normalizeOhlcBars, parseProviderTime, timeframeMilliseconds } from "../src/ohlc-data-contract.mjs";
const NOW=Date.parse("2026-11-29T12:00:00Z");
const bar=(datetime,overrides={})=>({datetime,open:"100",high:"105",low:"98",close:"103",volume:"10",...overrides});
test("timeframe registry only accepts explicit supported intervals",()=>{assert.equal(timeframeMilliseconds("1h"),3600000);assert.equal(timeframeMilliseconds("15min"),900000);assert.equal(timeframeMilliseconds("2h"),7200000);assert.equal(timeframeMilliseconds("tick"),null);});
test("provider datetimes without offsets are interpreted as UTC",()=>{assert.equal(parseProviderTime("2026-11-29 10:00:00"),Date.parse("2026-11-29T10:00:00Z"));assert.equal(parseProviderTime("invalid"),null);});
test("normalizes, sorts and deduplicates completed OHLC bars",()=>{const r=normalizeOhlcBars([bar("2026-11-29 10:00:00"),bar("2026-11-29 08:00:00"),bar("2026-11-29 10:00:00",{close:"104"}),bar("2026-11-29 11:30:00")],{interval:"1h",now:NOW,retrievedAt:"2026-11-29T12:00:00Z",sourceSymbol:"TEST"});assert.equal(r.bars.length,2);assert.equal(r.bars[0].time,"2026-11-29T08:00:00.000Z");assert.equal(r.bars[1].close,104);assert.equal(r.quality.forming_excluded_count,1);assert.equal(r.quality.duplicate_count,1);assert.equal(r.bars[0].is_complete,true);});
test("rejects malformed, crossed and negative-volume bars",()=>{const r=normalizeOhlcBars([bar("2026-11-29 08:00:00",{high:"97"}),bar("2026-11-29 09:00:00",{volume:"-1"}),bar("not-a-time")],{interval:"1h",now:NOW,retrievedAt:"2026-11-29T12:00:00Z",sourceSymbol:"TEST"});assert.equal(r.bars.length,0);assert.equal(r.quality.rejected_count,3);});
test("records missing intervals instead of fabricating candles",()=>{const r=normalizeOhlcBars([bar("2026-11-29 08:00:00"),bar("2026-11-29 10:00:00")],{interval:"1h",now:NOW,retrievedAt:"2026-11-29T12:00:00Z",sourceSymbol:"TEST"});assert.equal(r.quality.gap_count,1);assert.equal(r.quality.gaps[0].missing_intervals,1);assert.equal(r.bars.length,2);});
test("unsupported timeframe and invalid retrieval timestamp fail closed",()=>{assert.throws(()=>normalizeOhlcBars([],{interval:"1M"}),/Unsupported/);assert.throws(()=>normalizeOhlcBars([],{interval:"1h",retrievedAt:"bad",sourceSymbol:"TEST"}),/retrievedAt/);});

test("provider time parser accepts only complete valid calendar and clock fields",()=>{
 assert.equal(parseProviderTime("2026-11-29"),Date.parse("2026-11-29T00:00:00Z"));
 assert.equal(parseProviderTime("2026-11-29T10:00:00+01:00"),Date.parse("2026-11-29T09:00:00Z"));
 assert.equal(parseProviderTime("2026-11-29 10:00:00+0100"),Date.parse("2026-11-29T09:00:00Z"));
 for(const value of ["2026-02-30 10:00:00","2026-11-29T25:00:00","2026-11-29 garbage","2026-11-29 10:00:00 extra"]){
  assert.equal(parseProviderTime(value),null,value);
 }
});
test("OHLC normalization requires source symbol provenance and offset-aware retrieval time",()=>{
 assert.throws(()=>normalizeOhlcBars([],{interval:"1h",retrievedAt:"2026-11-29T12:00:00Z"}),/source symbol provenance/);
 assert.throws(()=>normalizeOhlcBars([],{interval:"1h",retrievedAt:"2026-11-29T12:00:00",sourceSymbol:"TEST"}),/timezone-aware ISO/);
 assert.throws(()=>normalizeOhlcBars([],{interval:"1h",retrievedAt:"2026-02-30T12:00:00Z",sourceSymbol:"TEST"}),/timezone-aware ISO/);
});
