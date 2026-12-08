const RIGHTS_STATES = Object.freeze(["UNKNOWN","REVIEW_REQUIRED","PERSONAL_INTERNAL_ONLY","COMMERCIAL_DISPLAY_APPROVED","REDISTRIBUTION_APPROVED","RESTRICTED"]);
const USE_CASES = Object.freeze(["internal_research","commercial_display","redistribution"]);
const PROVIDER_POLICIES = Object.freeze([
 {id:"fred",label:"FRED / ALFRED",defaultRightsState:"REVIEW_REQUIRED",attributionRequired:true,seriesLevelReview:true,notes:"FRED API terms require attribution and an application notice. Series may be third-party owned; non-personal use requires series-owner permission where applicable. Review each series and the current terms before external display."},
 {id:"ecb_statistics",label:"ECB public statistics",defaultRightsState:"COMMERCIAL_DISPLAY_APPROVED",attributionRequired:true,seriesLevelReview:true,notes:"Publicly available ESCB statistics may be reused free of charge with source attribution and without modifying the statistics or metadata. Third-party data is excluded unless its originator permits reuse."},
 {id:"cftc_public_reporting",label:"CFTC Public Reporting Environment",defaultRightsState:"REVIEW_REQUIRED",attributionRequired:true,seriesLevelReview:true,notes:"The CFTC exposes public reporting data and an API. This registry does not infer a broad commercial redistribution licence from API availability; legal review is required."},
 {id:"oecd_sdmx",label:"OECD SDMX Data Explorer",defaultRightsState:"REVIEW_REQUIRED",attributionRequired:true,seriesLevelReview:true,notes:"OECD SDMX API access is free subject to OECD terms, but individual datasets may include third-party-owned data or additional restrictions. Review the exact dataflow, series metadata, source ownership, permitted use and citation before display or redistribution."},
 {id:"twelve_data",label:"Twelve Data",defaultRightsState:"PERSONAL_INTERNAL_ONLY",attributionRequired:true,seriesLevelReview:true,notes:"Individual plans are personal/internal use. Commercial display requires an eligible business plan and exchange permissions; redistribution requires a separate agreement. Some non-US price data requires additional approval."},
 {id:"alpha_vantage",label:"Alpha Vantage",defaultRightsState:"REVIEW_REQUIRED",attributionRequired:true,seriesLevelReview:true,notes:"Commercial use requires contacting sales; confirm the applicable market-data and redistribution rights in writing."},
 {id:"biquote_evaluation",label:"BiQuote evaluation endpoint",defaultRightsState:"REVIEW_REQUIRED",attributionRequired:true,seriesLevelReview:true,notes:"Endpoint availability is not a data licence. Obtain and record provider permission and permitted use before production display."}
]);
function policyFor(providerId){return PROVIDER_POLICIES.find(item=>item.id===providerId)||null;}
function assessProviderEntitlement(providerId,grant={},useCase="commercial_display"){
 const policy=policyFor(providerId),reasons=[];
 if(!policy)return {providerId,useCase,eligible:false,state:"UNKNOWN",reasons:["provider_not_registered"]};
 if(!USE_CASES.includes(useCase))return {providerId,useCase,eligible:false,state:"UNKNOWN",reasons:["use_case_invalid"]};
 const state=RIGHTS_STATES.includes(grant.rightsState)?grant.rightsState:policy.defaultRightsState;
 if(state==="RESTRICTED")reasons.push("provider_or_series_restricted");
 if(state==="UNKNOWN"||state==="REVIEW_REQUIRED")reasons.push("rights_review_required");
 if(useCase==="internal_research"&&state==="PERSONAL_INTERNAL_ONLY"){} 
 else if(useCase==="commercial_display"&&!["COMMERCIAL_DISPLAY_APPROVED","REDISTRIBUTION_APPROVED"].includes(state))reasons.push("commercial_display_not_approved");
 else if(useCase==="redistribution"&&state!=="REDISTRIBUTION_APPROVED")reasons.push("redistribution_not_approved");
 if(policy.seriesLevelReview&&grant.seriesReviewed!==true)reasons.push("series_level_rights_not_reviewed");
 if(policy.attributionRequired&&grant.attributionConfigured!==true)reasons.push("required_attribution_not_configured");
 if(!String(grant.licenseReference||"").trim())reasons.push("written_license_or_terms_reference_missing");
 if(grant.expiresAt){const expiry=Date.parse(grant.expiresAt);if(!Number.isFinite(expiry)||expiry<=Date.now())reasons.push("license_expired_or_expiry_invalid");}
 return {providerId,useCase,eligible:reasons.length===0,state,reasons,attributionRequired:policy.attributionRequired,seriesLevelReview:policy.seriesLevelReview};
}
function assessSeriesEntitlement(providerId,seriesId,grant={},useCase="commercial_display"){
 if(typeof seriesId!=="string"||!seriesId.trim())return {eligible:false,state:"UNKNOWN",reasons:["series_id_required"]};
 const result=assessProviderEntitlement(providerId,{...grant,seriesReviewed:grant.seriesReviewed===true&&grant.seriesId===seriesId},useCase);
 return {...result,seriesId};
}
export {RIGHTS_STATES,USE_CASES,PROVIDER_POLICIES,policyFor,assessProviderEntitlement,assessSeriesEntitlement};
