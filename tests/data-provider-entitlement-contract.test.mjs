import test from "node:test";
import assert from "node:assert/strict";
import {PROVIDER_POLICIES,policyFor,assessProviderEntitlement,assessSeriesEntitlement} from "../src/data-provider-entitlement-contract.mjs";
test("provider catalog records conservative default rights and attribution",()=>{
 assert.ok(PROVIDER_POLICIES.length>=7);
 assert.equal(policyFor("twelve_data").defaultRightsState,"REVIEW_REQUIRED");
 assert.equal(policyFor("ecb_statistics").defaultRightsState,"REVIEW_REQUIRED");
 assert.equal(policyFor("ecb_statistics").attributionRequired,true);
 assert.equal(policyFor("fred").seriesLevelReview,true);
});
test("OECD SDMX remains blocked until exact dataset rights and attribution are reviewed",()=>{
 const policy=policyFor("oecd_sdmx");
 assert.equal(policy.defaultRightsState,"REVIEW_REQUIRED");
 assert.equal(policy.seriesLevelReview,true);
 const connected=assessProviderEntitlement("oecd_sdmx",{credentialsConfigured:true},"commercial_display");
 assert.equal(connected.eligible,false);
 assert.ok(connected.reasons.includes("rights_review_required"));
 const wrongSeries=assessSeriesEntitlement("oecd_sdmx","DF_NAAG_I",{rightsState:"COMMERCIAL_DISPLAY_APPROVED",seriesReviewed:true,seriesId:"OTHER_DATAFLOW",attributionConfigured:true,licenseReference:"OECD terms reviewed"},"commercial_display");
 assert.equal(wrongSeries.eligible,false);
 assert.ok(wrongSeries.reasons.includes("series_level_rights_not_reviewed"));
});
test("API availability or credentials never imply commercial display permission",()=>{
 for(const id of ["fred","cftc_public_reporting","alpha_vantage","biquote_evaluation","twelve_data"]){
  const result=assessProviderEntitlement(id,{credentialsConfigured:true},"commercial_display");
  assert.equal(result.eligible,false,id);
 }
});
test("commercial display requires written rights reference, series review and attribution",()=>{
 const incomplete=assessProviderEntitlement("ecb_statistics",{rightsState:"COMMERCIAL_DISPLAY_APPROVED",seriesReviewed:true,attributionConfigured:true},"commercial_display");
 assert.equal(incomplete.eligible,false);
 assert.ok(incomplete.reasons.includes("written_license_or_terms_reference_missing"));
 const ready=assessProviderEntitlement("ecb_statistics",{rightsState:"COMMERCIAL_DISPLAY_APPROVED",seriesReviewed:true,attributionConfigured:true,licenseReference:"https://example.com/approved-terms"},"commercial_display");
 assert.equal(ready.eligible,true);
});
test("redistribution requires explicit redistribution approval",()=>{
 const result=assessProviderEntitlement("twelve_data",{rightsState:"COMMERCIAL_DISPLAY_APPROVED",seriesReviewed:true,attributionConfigured:true,licenseReference:"contract-123"},"redistribution");
 assert.equal(result.eligible,false);
 assert.ok(result.reasons.includes("redistribution_not_approved"));
});
test("series-level approval cannot be borrowed from another series",()=>{
 const result=assessSeriesEntitlement("fred","DGS10",{rightsState:"COMMERCIAL_DISPLAY_APPROVED",seriesReviewed:true,seriesId:"UNRATE",attributionConfigured:true,licenseReference:"series-review"},"commercial_display");
 assert.equal(result.eligible,false);
 assert.ok(result.reasons.includes("series_level_rights_not_reviewed"));
});
test("expired licences are blocked",()=>{
 const result=assessProviderEntitlement("ecb_statistics",{rightsState:"COMMERCIAL_DISPLAY_APPROVED",seriesReviewed:true,attributionConfigured:true,licenseReference:"contract",expiresAt:"2000-01-01"},"commercial_display");
 assert.equal(result.eligible,false);
 assert.ok(result.reasons.includes("license_expired_or_expiry_invalid"));
});
test("unknown provider and invalid use cases fail closed",()=>{
 assert.equal(assessProviderEntitlement("unknown",{}).eligible,false);
 assert.equal(assessProviderEntitlement("ecb_statistics",{},"something").eligible,false);
});
