import test from "node:test";
import assert from "node:assert/strict";
import {MIN_PAIRED_RETURNS,validateSeries,assessAlignment} from "../src/cross-asset-contract.mjs";
const NOW=Date.parse("2026-11-30T12:00:00Z");
function series(instrument,offset=0){
 const observations=Array.from({length:MIN_PAIRED_RETURNS+1},(_,i)=>({timestamp:new Date(NOW-(MIN_PAIRED_RETURNS-i)*86400000).toISOString(),close:100+i+offset}));
 return {instrument,source:"Test licensed feed",sourceUrl:"https://example.test/data",licenseStatus:"permitted",timeframe:"1day",returnConvention:"simple_close_to_close",observations};
}
test("cross-asset series requires provenance, permission, timeframe and valid closes",()=>{
 const s=series("SPX");
 assert.equal(validateSeries(s,{now:NOW,maxAgeMs:86400000}).status,"ready");
 assert.equal(validateSeries({...s,licenseStatus:"unknown"},{now:NOW}).status,"blocked");
 assert.equal(validateSeries({...s,sourceUrl:null},{now:NOW}).valid,false);
 const malformed=series("BAD");malformed.observations[5].timestamp="not-a-date";
 assert.equal(validateSeries(malformed,{now:NOW}).status,"invalid_data");
});
test("stale, future and non-monotonic observations fail closed",()=>{
 const s=series("DXY");
 assert.equal(validateSeries(s,{now:NOW+5*86400000,maxAgeMs:86400000}).status,"stale");
 const future=series("VIX");future.observations.at(-1).timestamp=new Date(NOW+1000).toISOString();
 assert.equal(validateSeries(future,{now:NOW}).status,"invalid_time");
 const duplicate=series("GOLD");duplicate.observations[2].timestamp=duplicate.observations[1].timestamp;
 assert.equal(validateSeries(duplicate,{now:NOW}).status,"invalid_data");
});
test("alignment requires exact shared timestamps and a common timeframe",()=>{
 const a=series("SPX"),b=series("DXY",2);
 assert.equal(assessAlignment([a,b],{now:NOW,maxAgeMs:86400000}).available,true);
 b.timeframe="1week";
 assert.equal(assessAlignment([a,b],{now:NOW,maxAgeMs:86400000}).status,"incompatible_series");
});
test("insufficient shared history does not produce an alignment result",()=>{
 const a=series("SPX"),b=series("DXY");
 b.observations=b.observations.map(point=>({...point,timestamp:new Date(Date.parse(point.timestamp)-10*86400000).toISOString()}));
 assert.equal(assessAlignment([a,b],{now:NOW,maxAgeMs:60*86400000}).status,"insufficient_overlap");
});
test("alignment never emits a correlation or trading signal",()=>{
 const result=assessAlignment([series("SPX"),series("DXY")],{now:NOW,maxAgeMs:86400000});
 assert.equal(Object.hasOwn(result,"correlation"),false);
 assert.equal(Object.hasOwn(result,"signal"),false);
});

test("cross-asset timestamps require valid timezone-aware ISO 8601 dates",()=>{
 const timezoneLess=series("TIMEZONELESS");timezoneLess.observations[4].timestamp="2026-11-29T10:00:00";
 assert.equal(validateSeries(timezoneLess,{now:NOW,maxAgeMs:86400000}).status,"invalid_data");
 const invalidDate=series("INVALIDDATE");invalidDate.observations[4].timestamp="2026-02-30T10:00:00Z";
 assert.equal(validateSeries(invalidDate,{now:NOW,maxAgeMs:86400000}).status,"invalid_data");
});
test("cross-asset provenance rejects non-HTTP source URLs",()=>{
 const s=series("UNSAFE");
 assert.equal(validateSeries({...s,sourceUrl:"javascript:alert(1)"},{now:NOW,maxAgeMs:86400000}).status,"invalid_data");
 assert.equal(validateSeries({...s,sourceUrl:"not a URL"},{now:NOW,maxAgeMs:86400000}).status,"invalid_data");
});

test("cross-asset validation rejects invalid explicit reference times and freshness limits",()=>{
 const s=series("INVALID_OPTIONS");
 for(const now of [NaN,Infinity,-Infinity,"2026-11-30T12:00:00Z",null]){
  assert.equal(validateSeries(s,{now}).status,"invalid_reference_time");
 }
 for(const maxAgeMs of [0,-1,NaN,Infinity,"86400000",null]){
  assert.equal(validateSeries(s,{now:NOW,maxAgeMs}).status,"invalid_freshness_limit");
 }
 assert.equal(validateSeries(s,{now:NOW,maxAgeMs:86400000}).status,"ready");
});
test("cross-asset validation rejects malformed options without throwing",()=>{
 const s=series("INVALID_OPTIONS");
 for(const options of [null,[], "invalid", 42]){
  assert.equal(validateSeries(s,options).status,"invalid_options");
  assert.equal(assessAlignment([s,series("OTHER")],options).status,"invalid_options");
 }
});

test("alignment handles null and malformed series entries without throwing",()=>{
 for(const bad of [null,undefined,42,"invalid"]){
  const result=assessAlignment([series("SPX"),bad],{now:NOW,maxAgeMs:86400000});
  assert.equal(result.available,false);
  assert.match(result.reason,/Series 2/);
 }
});
test("alignment rejects duplicate instrument identifiers instead of comparing a market with itself",()=>{
 const a=series("SPX");
 const duplicate={...series("SPX"),observations:series("SPX",5).observations};
 const result=assessAlignment([a,duplicate],{now:NOW,maxAgeMs:86400000});
 assert.equal(result.available,false);
 assert.equal(result.status,"duplicate_instruments");
});
test("alignment rejects non-canonical whitespace-padded instrument identifiers",()=>{
 const result=assessAlignment([series("SPX"),{...series(" SPX ")}],{now:NOW,maxAgeMs:86400000});
 assert.equal(result.available,false);
 assert.equal(result.status,"invalid_data");
});

test("cross-asset provenance URLs reject embedded credentials and secret query parameters",()=>{
 const base=series("SPX");
 assert.equal(validateSeries(base,{now:NOW}).valid,true);
 for(const sourceUrl of [
  "https://user:password@example.com/market-data",
  "https://example.com/market-data?api_key=private",
  "https://example.com/market-data?access_token=private",
  "https://example.com/market-data?secret=private"
 ]){
  assert.equal(validateSeries({...base,sourceUrl},{now:NOW}).status,"invalid_data",sourceUrl);
 }
});

test("cross-asset instrument, source and timeframe metadata must be canonical bounded text",()=>{
 const base=series("SPX");
 for(const instrument of [" SPX","SPX ","X".repeat(41),"BAD"+String.fromCharCode(0)+"ID"]){
  assert.equal(validateSeries({...base,instrument},{now:NOW}).status,"invalid_data",JSON.stringify(instrument));
 }
 for(const source of [" FRED","FRED ","S".repeat(121)]){
  assert.equal(validateSeries({...base,source},{now:NOW}).status,"invalid_data",JSON.stringify(source));
 }
 for(const timeframe of [" 1day","1day ","T".repeat(33)]){
  assert.equal(validateSeries({...base,timeframe},{now:NOW}).status,"invalid_data",JSON.stringify(timeframe));
 }
 assert.equal(validateSeries(base,{now:NOW}).valid,true);
});
