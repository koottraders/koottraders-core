import test from "node:test";
import assert from "node:assert/strict";
import {classifyObservationFreshness,makeSourceObservation,summarizeSource} from "../src/intelligence-data-contract.mjs";

const NOW=Date.parse("2026-11-29T12:00:00Z");
test("daily observation freshness uses calendar-day age",()=>{
 assert.deepEqual(classifyObservationFreshness("2026-11-27",NOW,4),{status:"fresh",age_days:2,reason:null});
 assert.equal(classifyObservationFreshness("2026-11-20",NOW,4).status,"stale");
});
test("future, missing and malformed observation periods fail closed",()=>{
 assert.equal(classifyObservationFreshness("2026-11-30",NOW,4).status,"invalid_time");
 assert.equal(classifyObservationFreshness(null,NOW,4).status,"unavailable");
 assert.equal(classifyObservationFreshness("not-a-date",NOW,4).status,"unavailable");
});
test("accepts ISO timestamp report periods while preserving the original period",()=>{
 const freshness=classifyObservationFreshness("2026-11-17T00:00:00.000",NOW,14);
 assert.equal(freshness.status,"fresh");
 assert.equal(freshness.age_days,12);
});
test("source observation preserves source period and leaves publication time unknown",()=>{
 const item=makeSourceObservation({value:4.25,unit:"percent",source:"FRED",sourceUrl:"https://fred.stlouisfed.org/series/DFF",seriesId:"DFF",observationPeriod:"2026-11-27",retrievedAt:"2026-11-29T12:00:00.000Z",frequency:"daily",maxAgeDays:4},NOW);
 assert.equal(item.value,4.25);
 assert.equal(item.observation_period,"2026-11-27");
 assert.equal(item.published_at,null);
 assert.equal(item.publication_time_status,"not_supplied_by_source");
 assert.equal(item.freshness_status,"fresh");
});
test("invalid numeric observations and incomplete source metadata are rejected",()=>{
 assert.throws(()=>makeSourceObservation({value:NaN,source:"FRED",sourceUrl:"x",seriesId:"DFF",retrievedAt:"x",frequency:"daily",observationPeriod:"2026-11-27",maxAgeDays:4}),/finite/);
 assert.throws(()=>makeSourceObservation({value:1,source:"FRED"}),/metadata/);
});
test("source health is based on latest observation per series while archive coverage stays separate",()=>{
 const rows=[
  {metric_id:"DFF",series_id:"DFF",observation_period:"2026-11-20",freshness_status:"stale",age_days:9},
  {metric_id:"DFF",series_id:"DFF",observation_period:"2026-11-29",freshness_status:"fresh",age_days:0},
  {metric_id:"DGS10",series_id:"DGS10",observation_period:"2026-11-29",freshness_status:"fresh",age_days:0}
 ];
 const summary=summarizeSource("fred","FRED",rows);
 assert.equal(summary.status,"connected");
 assert.equal(summary.archive_status,"partial");
 assert.equal(summary.observation_count,3);
 assert.equal(summary.stale_count,1);
 assert.equal(summary.series_count,2);
 assert.equal(summary.fresh_series_count,2);
 assert.equal(summary.stale_series_count,0);
 assert.equal(summary.latest_observation_period,"2026-11-29");
 assert.equal(summary.series.find(x=>x.series_id==="DFF").latest_observation_period,"2026-11-29");
});
test("source is partial when at least one series latest point is stale",()=>{
 const summary=summarizeSource("fred","FRED",[
  {metric_id:"DFF",series_id:"DFF",observation_period:"2026-11-29",freshness_status:"fresh"},
  {metric_id:"DGS10",series_id:"DGS10",observation_period:"2026-11-20",freshness_status:"stale"}
 ]);
 assert.equal(summary.status,"partial");
 assert.equal(summary.fresh_series_count,1);
 assert.equal(summary.stale_series_count,1);
});
test("source is stale when every latest series observation is stale",()=>{
 const summary=summarizeSource("ecb","ECB",[
  {metric_id:"rate",series_id:"EXR",observation_period:"2026-11-20",freshness_status:"stale"}
 ]);
 assert.equal(summary.status,"stale");
 assert.equal(summary.archive_status,"stale");
});
test("source summary reports unavailable when no observations exist",()=>{
 assert.equal(summarizeSource("ecb","ECB",[], "feed unavailable").status,"unavailable");
});

test("missing, negative or non-finite freshness limits fail closed",()=>{
 for(const limit of [undefined,null,-1,NaN,Infinity,"7"]){
  const result=classifyObservationFreshness("2026-11-29",NOW,limit);
  assert.equal(result.status,"unavailable");
  assert.match(result.reason,/freshness limit/i);
 }
 assert.equal(classifyObservationFreshness("2026-11-29",NaN,7).status,"unavailable");
});
test("source observations require valid source URL and retrieval timestamp",()=>{
 const input={value:3.5,unit:"percent",source:"FRED",sourceUrl:"https://fred.stlouisfed.org/series/DGS10",seriesId:"DGS10",observationPeriod:"2026-11-29",retrievedAt:"2026-11-29T12:00:00.000Z",frequency:"daily",maxAgeDays:7};
 assert.equal(makeSourceObservation({...input,maxAgeDays:undefined},NOW).freshness_status,"unavailable");
 assert.throws(()=>makeSourceObservation({...input,sourceUrl:"javascript:alert(1)"},NOW),/HTTP\(S\)/);
 assert.throws(()=>makeSourceObservation({...input,retrievedAt:"yesterday-ish"},NOW),/retrieval timestamp/i);
});
test("metadata cannot override validated source or freshness fields",()=>{
 const input={value:3.5,unit:"percent",source:"FRED",sourceUrl:"https://fred.stlouisfed.org/series/DGS10",seriesId:"DGS10",observationPeriod:"2026-11-29",retrievedAt:"2026-11-29T12:00:00.000Z",frequency:"daily",maxAgeDays:7,metadata:{value:Infinity,source:"UNVERIFIED",source_url:"javascript:alert(1)",freshness_status:"fresh",age_days:-999,metric_id:"yield_10y"}};
 const item=makeSourceObservation(input,NOW);
 assert.equal(item.value,3.5);
 assert.equal(item.source,"FRED");
 assert.equal(item.source_url,input.sourceUrl);
 assert.equal(item.freshness_status,"fresh");
 assert.equal(item.age_days,0);
 assert.equal(item.metric_id,"yield_10y");
});

test("observation periods reject trailing junk, impossible dates and invalid timestamps",()=>{
 for(const period of ["2026-11-29 garbage","2026-02-30","2026-11-29T25:00:00Z","2026-11-29T12:00:00Z trailing"]){
  assert.equal(classifyObservationFreshness(period,NOW,7).status,"unavailable",period);
 }
 assert.equal(classifyObservationFreshness("2026-11-29T12:00:00Z",NOW,7).status,"fresh");
});
test("retrieval timestamps must be valid timezone-aware ISO 8601",()=>{
 const input={value:1,source:"FRED",sourceUrl:"https://fred.stlouisfed.org/series/DFF",seriesId:"DFF",observationPeriod:"2026-11-29",retrievedAt:"2026-11-29T12:00:00.000Z",frequency:"daily",maxAgeDays:7};
 for(const retrievedAt of ["2026-11-29T12:00:00","11/29/2026","2026-02-30T12:00:00Z","2026-11-29T25:00:00Z"]){
  assert.throws(()=>makeSourceObservation({...input,retrievedAt},NOW),/timezone-aware ISO 8601/i);
 }
 assert.equal(makeSourceObservation(input,NOW).retrieved_at,input.retrievedAt);
});
