import test from "node:test";
import assert from "node:assert/strict";
import { rollingReturnCorrelation } from "../src/market-analytics-contract.mjs";
function series(symbol, closes, times = Array.from({length:closes.length},(_,i)=>i)) {
  return closes.map((close, i) => ({ time: new Date(times[i] * 60000).toISOString(), open_time_ms: times[i] * 60000, close, is_complete: true, source: "fixture", source_symbol: symbol, timeframe: "1min", timezone: "UTC" }));
}
const trendA=Array.from({length:36},(_,i)=>100+i);
const trendB=Array.from({length:36},(_,i)=>200+2*i);
test("computes rolling correlation from returns on exact shared timestamps", () => {
  const out = rollingReturnCorrelation(series("A",trendA),series("B",trendB),{window:30});
  assert.equal(out.values.length,35); assert.equal(out.values[0].correlation,null); assert.ok(Math.abs(out.values[29].correlation - 1) < 1e-10);
});
test("does not bridge missing candle intervals", () => {
  const times=Array.from({length:36},(_,i)=>i<2?i:i+1);
  const out = rollingReturnCorrelation(series("A",trendA,times),series("B",trendB,times),{window:30});
  assert.equal(out.usable_return_count,34); assert.equal(out.values[0].correlation,null);
});
test("rejects mixed timeframes and unprovenanced bars", () => {
  const a=series("A",trendA), b=series("B",trendB).map(x=>({...x,timeframe:"5min"}));
  assert.throws(()=>rollingReturnCorrelation(a,b),/matching timeframes/);
  assert.throws(()=>rollingReturnCorrelation(a,b.map(x=>({...x,timeframe:"1min",source:null}))),/missing source/);
});
test("requires distinct series and at least 30 paired returns", () => {
  const a=series("A",trendA);
  assert.throws(()=>rollingReturnCorrelation(a,a),/distinct/);
  assert.throws(()=>rollingReturnCorrelation(a,series("B",trendB),{window:20}),/at least 30/);
  assert.throws(()=>rollingReturnCorrelation(a,series("B",trendB),{window:30,minSamples:20}),/between 30/);
});
test("returns null for zero-variance return windows", () => {
  const out=rollingReturnCorrelation(series("A",trendA),series("B",Array(36).fill(200)),{window:30});
  assert.equal(out.values.at(-1).correlation,null);
});

test("rejects candle times that disagree with their canonical UTC epoch",()=>{
 const a=series("A",trendA),b=series("B",trendB);
 a[5]={...a[5],time:"2026-11-30T00:00:00.000Z"};
 assert.throws(()=>rollingReturnCorrelation(a,b,{window:30}),/inconsistent UTC timestamp/);
});
test("rejects fractional and unsafe candle epoch values",()=>{
 const a=series("A",trendA),b=series("B",trendB);
 a[4]={...a[4],open_time_ms:a[4].open_time_ms+0.5};
 assert.throws(()=>rollingReturnCorrelation(a,b,{window:30}),/incomplete or invalid bar/);
});
