import test from "node:test";
import assert from "node:assert/strict";
import {REQUIRED_DOMAINS,validateEvidence,freshness,assessEvidenceSet,assessCorrelationReadiness} from "../src/evidence-confluence.mjs";
const NOW=Date.parse("2026-12-08T12:00:00Z");
const evidence=(domain,overrides={})=>({id:"evidence-"+domain,domain,source:"Official source",sourceUrl:"https://example.com/data",value:1,unit:"index",frequency:"daily",observationPeriod:"2026-12-08",observedAt:"2026-12-08T11:00:00Z",retrievedAt:"2026-12-08T11:05:00Z",releaseState:"final",timeframe:"daily",permitted:true,...overrides});
test("requires macro, currency and cross-asset evidence domains",()=>{
 assert.deepEqual(REQUIRED_DOMAINS,["macro","currency","cross_asset"]);
 const result=assessEvidenceSet(REQUIRED_DOMAINS.map(domain=>evidence(domain)),{now:NOW,maxAgeMs:3600000});
 assert.equal(result.status,"EVIDENCE_ALIGNED");assert.equal(result.aligned,true);assert.equal(result.freshCount,3);
 assert.equal(result.scoring,"LOCKED");assert.equal(result.directionalConclusion,"UNAVAILABLE");
});
test("rejects secret-bearing and credential-bearing source URLs",()=>{
 assert.equal(validateEvidence(evidence("macro",{sourceUrl:"https://user:pass@example.com/data"}),NOW).valid,false);
 assert.equal(validateEvidence(evidence("macro",{sourceUrl:"https://example.com/data?api_key=secret"}),NOW).valid,false);
});
test("blocks unpermitted, stale, invalid and duplicate evidence",()=>{
 const rows=REQUIRED_DOMAINS.map(domain=>evidence(domain));
 rows[1]={...rows[1],permitted:false};rows[2]={...rows[2],observedAt:"2026-12-07T00:00:00Z",retrievedAt:"2026-12-07T00:01:00Z"};
 const result=assessEvidenceSet([...rows,rows[0]],{now:NOW,maxAgeMs:3600000});
 assert.equal(result.status,"BLOCKED");assert.ok(result.reasons.includes("duplicate_evidence_ids"));
 assert.ok(result.reasons.includes("invalid_or_unpermitted_records"));
});
test("rejects retrieval timestamps before observation and future retrieval",()=>{
 assert.ok(validateEvidence(evidence("macro",{retrievedAt:"2026-12-08T10:00:00Z"}),NOW).errors.includes("retrieved_before_observation"));
 assert.ok(validateEvidence(evidence("macro",{retrievedAt:"2026-12-08T13:00:00Z"}),NOW).errors.includes("retrieval_time_in_future"));
});
test("freshness rejects future observations and missing policy",()=>{
 assert.equal(freshness(evidence("macro"),NOW,3600000).status,"fresh");
 assert.equal(freshness(evidence("macro",{observedAt:"2026-12-08T13:00:00Z"}),NOW,3600000).status,"invalid_time");
 assert.equal(assessEvidenceSet([evidence("macro")],{now:NOW}).status,"BLOCKED");
});
test("correlation readiness requires 30 unique aligned permitted pairs and stays non-causal",()=>{
 const rows=Array.from({length:30},(_,i)=>({left:i,right:i*i+1,timestamp:new Date(NOW-(29-i)*60000).toISOString()}));
 const result=assessCorrelationReadiness(rows,{minimumPairs:30,sameTimeframe:true,sameReturnConvention:true,permitted:true});
 assert.equal(result.available,true);assert.equal(result.status,"DESCRIPTIVE_ONLY");assert.equal(result.causal,false);
 assert.equal(assessCorrelationReadiness(rows.slice(0,29),{sameTimeframe:true,sameReturnConvention:true,permitted:true}).available,false);
});
