import test from "node:test";
import assert from "node:assert/strict";
import { alignCompletedBars, assertSingleSeriesProvenance, normalizeStoredBars, summarizeStoredBarGaps } from "../src/ohlc-sync-contract.mjs";
const bar = (time, complete = true) => ({open_time_ms:time,time:new Date(time).toISOString(),is_complete:complete,close:100});
test("aligns only exact matching completed candle opens", () => {
 const left=[bar(1000),bar(2000),bar(3000,false),bar(4000)],right=[bar(1000),bar(2500),bar(4000)];
 assert.deepEqual(alignCompletedBars(left,right).map(pair=>pair.open_time_ms),[1000,4000]);
});
test("does not fabricate missing bars or match nearby timestamps",()=>assert.equal(alignCompletedBars([bar(1000)],[bar(1001)]).length,0));
test("rejects malformed series input",()=>assert.throws(()=>alignCompletedBars(null,[]),/arrays/));
test("rejects mixed provider provenance",()=>{
 const base={source:"Provider",source_symbol:"XAU/USD",timezone:"UTC",timeframe:"1h"};
 assert.equal(assertSingleSeriesProvenance([{...base},{...base}]),true);
 assert.throws(()=>assertSingleSeriesProvenance([base,{...base,source:"other"}]),/Mixed source/);
});
test("normalizes stored completeness and timestamp fields",()=>{
 const [stored]=normalizeStoredBars([{open_time:"2026-11-30T10:00:00.000Z",open_time_ms:1796032800000,is_complete:1,timeframe:"1h"}]);
 assert.equal(stored.time,stored.open_time);assert.equal(stored.is_complete,true);assert.equal(stored.timeframe,"1h");
 assert.equal(normalizeStoredBars([{is_complete:0}])[0].is_complete,false);assert.throws(()=>normalizeStoredBars(null),/array/);
});
test("summarizes archive gaps without inventing bars",()=>{
 const summary=summarizeStoredBarGaps([bar(0),bar(180000),bar(240000),bar(450000)],60000);
 assert.equal(summary.scope,"stored_archive_window");assert.equal(summary.candle_count,4);assert.equal(summary.gap_count,2);
 assert.equal(summary.missing_interval_count,2);assert.equal(summary.irregular_spacing_count,1);
 assert.equal(summary.rejected_count,null);assert.equal(summary.duplicate_count,null);
});
test("validates gap summary inputs and empty windows",()=>{
 assert.equal(summarizeStoredBarGaps([],60000).gap_count,0);
 assert.throws(()=>summarizeStoredBarGaps(null,60000),/array/);assert.throws(()=>summarizeStoredBarGaps([],0),/interval/);
});
