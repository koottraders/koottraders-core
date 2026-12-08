"use strict";

export const REQUIRED_DOMAINS=["macro","currency","cross_asset"];
const ALLOWED_FREQUENCIES=["intraday","daily","weekly","monthly","quarterly","annual","event"];
const ALLOWED_RELEASE_STATES=["preliminary","final","revised","unknown"];
function validOffsetTimestamp(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value))return false;
 const datePart=value.slice(0,10),dateStart=Date.parse(datePart+"T00:00:00.000Z");
 return Number.isFinite(dateStart)&&new Date(dateStart).toISOString().slice(0,10)===datePart&&Number.isFinite(Date.parse(value));
}
function validSourceUrl(value){
 if(typeof value!=="string"||!value||value!==value.trim())return false;
 try{const url=new URL(value);return (url.protocol==="http:"||url.protocol==="https:")&&!url.username&&!url.password&&![...url.searchParams.keys()].some(key=>/^(?:api[_-]?key|access[_-]?token|auth(?:orization)?|token|password|passwd|secret)$/i.test(key));}catch{return false;}
}
export function validateEvidence(item,now=Date.now()){
 const errors=[];
 if(!item||typeof item!=="object")return {valid:false,errors:["evidence_record_required"]};
 if(typeof item.id!=="string"||!item.id.trim())errors.push("id_required");
 else if(item.id.length<3||item.id.length>160||item.id!==item.id.trim()||/[\u0000-\u001f\u007f-\u009f]/.test(item.id))errors.push("id_invalid");
 if(!REQUIRED_DOMAINS.includes(item.domain))errors.push("domain_invalid");
 if(!String(item.source||"").trim())errors.push("source_required");
 if(!validSourceUrl(item.sourceUrl))errors.push("source_url_invalid");
 if(!Number.isFinite(item.value))errors.push("finite_value_required");
 if(!String(item.unit||"").trim())errors.push("unit_required");
 if(!ALLOWED_FREQUENCIES.includes(item.frequency))errors.push("frequency_invalid");
 if(!String(item.observationPeriod||"").trim())errors.push("observation_period_required");
 for(const key of ["observedAt","retrievedAt"])if(!validOffsetTimestamp(item[key]))errors.push(key+"_invalid");
 const observedValid=validOffsetTimestamp(item.observedAt),retrievedValid=validOffsetTimestamp(item.retrievedAt);
 if(observedValid&&retrievedValid){
  if(Date.parse(item.retrievedAt)<Date.parse(item.observedAt))errors.push("retrieved_before_observation");
  if(Number.isFinite(now)&&Date.parse(item.retrievedAt)>now)errors.push("retrieval_time_in_future");
 }
 if(!ALLOWED_RELEASE_STATES.includes(item.releaseState||"unknown"))errors.push("release_state_invalid");
 if(!["daily","weekly","monthly"].includes(item.timeframe))errors.push("timeframe_invalid");
 if(item.permitted!==true)errors.push("source_permission_unverified");
 return {valid:errors.length===0,errors};
}
export function freshness(item,now,maxAgeMs){
 const observed=validOffsetTimestamp(item?.observedAt)?Date.parse(item.observedAt):NaN;
 if(!Number.isFinite(observed)||!Number.isFinite(now)||!Number.isFinite(maxAgeMs)||maxAgeMs<0)return {status:"unavailable",ageMs:null};
 const ageMs=now-observed;
 if(ageMs<0)return {status:"invalid_time",ageMs};
 return {status:ageMs<=maxAgeMs?"fresh":"stale",ageMs};
}
export function assessEvidenceSet(items,config={}){
 if(!config||typeof config!=="object"||Array.isArray(config))return {status:"BLOCKED",scoring:"LOCKED",directionalConclusion:"UNAVAILABLE",recordCount:Array.isArray(items)?items.length:0,validCount:0,freshCount:0,domainCoverage:Object.fromEntries(REQUIRED_DOMAINS.map(d=>[d,false])),aligned:false,reasons:["invalid_options"]};
 const records=Array.isArray(items)?items:[];
 const now=config.now===undefined?Date.now():config.now;
 const candidates=records.filter(x=>validateEvidence(x,now).valid);
 const idCounts=new Map();candidates.forEach(x=>{const id=x.id;idCounts.set(id,(idCounts.get(id)||0)+1);});
 const duplicateIds=new Set([...idCounts].filter(([,count])=>count>1).map(([id])=>id));
 const valid=candidates.filter(x=>!duplicateIds.has(x.id));
 const maxAgeMs=config.maxAgeMs;
 const freshnessPolicyValid=Number.isFinite(now)&&Number.isFinite(maxAgeMs)&&maxAgeMs>=0;
 const fresh=freshnessPolicyValid?valid.filter(x=>freshness(x,now,maxAgeMs).status==="fresh"):[];
 const domains=Object.fromEntries(REQUIRED_DOMAINS.map(d=>[d,fresh.some(x=>x.domain===d)]));
 const allDomains=REQUIRED_DOMAINS.every(d=>domains[d]);
 const timeframes=new Set(fresh.map(x=>x.timeframe));
 const timestamps=new Set(fresh.map(x=>x.observedAt));
 const aligned=allDomains&&timeframes.size===1&&timestamps.size===1;
 const reasons=[];
 if(!freshnessPolicyValid)reasons.push("freshness_policy_missing_or_invalid");
 if(!records.length)reasons.push("no_evidence_records");
 if(valid.length!==records.length)reasons.push("invalid_or_unpermitted_records");
 if(duplicateIds.size)reasons.push("duplicate_evidence_ids");
 if(fresh.length!==valid.length)reasons.push("stale_or_unavailable_observations");
 if(!allDomains)reasons.push("macro_currency_and_cross_asset_coverage_required");
 if(!aligned)reasons.push("exact_timestamp_and_timeframe_alignment_required");
 return {status:reasons.length?"BLOCKED":"EVIDENCE_ALIGNED",scoring:"LOCKED",directionalConclusion:"UNAVAILABLE",recordCount:records.length,validCount:valid.length,freshCount:fresh.length,domainCoverage:domains,aligned,reasons};
}
export function assessCorrelationReadiness(pairedReturns,config={}){
 if(!config||typeof config!=="object"||Array.isArray(config))return {available:false,pairedReturns:0,minimumPairs:30,status:"BLOCKED",causal:false,reasons:["invalid_options"]};
 const rows=Array.isArray(pairedReturns)?pairedReturns:[];
 const minimum=Number.isInteger(config.minimumPairs)&&config.minimumPairs>=30?config.minimumPairs:30;
 const valid=rows.filter(x=>Number.isFinite(x?.left)&&Number.isFinite(x?.right)&&validOffsetTimestamp(x.timestamp));
 const unique=new Set(valid.map(x=>x.timestamp));
 const sampleComplete=valid.length>=minimum&&unique.size===valid.length;
 const hasLeftVariation=sampleComplete&&valid.some(x=>x.left!==valid[0].left);
 const hasRightVariation=sampleComplete&&valid.some(x=>x.right!==valid[0].right);
 const ready=sampleComplete&&hasLeftVariation&&hasRightVariation&&config.sameTimeframe===true&&config.sameReturnConvention===true&&config.permitted===true;
 const reasons=ready?[]:["minimum_30_aligned_pairs_and_declared_method_required"];
 if(sampleComplete&&(!hasLeftVariation||!hasRightVariation))reasons.push("zero_variance_series");
 return {available:ready,pairedReturns:valid.length,minimumPairs:minimum,status:ready?"DESCRIPTIVE_ONLY":"BLOCKED",causal:false,reasons};
}
