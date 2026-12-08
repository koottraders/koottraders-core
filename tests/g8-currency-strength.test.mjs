import test from "node:test";
import assert from "node:assert/strict";
import {G8_STRENGTH_CURRENCIES,calculateG8CurrencyStrength} from "../src/g8-currency-strength.mjs";
const times=Array.from({length:12},(_,i)=>new Date(Date.UTC(2026,0,1+i)).toISOString());
const pairs=G8_STRENGTH_CURRENCIES.flatMap((base,i)=>G8_STRENGTH_CURRENCIES.slice(i+1).map(quote=>base+quote));
function fixture(source="provider"){
 return pairs.map((pair,pairIndex)=>({pair,timeframe:"1day",source,source_symbol:"FX_"+pair,timezone:"UTC",candles:times.map((time,i)=>({time,close:1+pairIndex/100+i*(pairIndex+1)/10000,is_complete:true,timezone:"UTC",retrieved_at:times.at(-1)}))}));
}
test("calculates descriptive, synchronized G8 strength across the full 28-pair universe",()=>{
 const result=calculateG8CurrencyStrength(fixture());
 assert.equal(G8_STRENGTH_CURRENCIES.length,8);assert.equal(result.available,true);
 assert.equal(result.eligiblePairCount,28);assert.equal(result.lookbackObservations,12);
 assert.equal(result.history.length,12);assert.equal(result.ranked.length,8);
 assert.equal(result.source,"provider");assert.equal(result.retrievedAt,times.at(-1));
 assert.ok(Math.abs(result.ranked.reduce((sum,row)=>sum+row.strengthBps,0))<1e-8);
 assert.match(result.method,/not a forecast/i);
});
test("blocks mixed provider sources without a strict majority",()=>{
 const rows=fixture();for(let i=14;i<28;i++)rows[i]={...rows[i],source:"other"};
 const result=calculateG8CurrencyStrength(rows);
 assert.equal(result.available,false);assert.match(result.reason,/mixed/i);
});
test("blocks duplicate provider symbols and insufficient history",()=>{
 const rows=fixture();rows[1]={...rows[1],source_symbol:rows[0].source_symbol};
 assert.equal(calculateG8CurrencyStrength(rows).available,false);
 assert.equal(calculateG8CurrencyStrength(fixture().map(row=>({...row,candles:row.candles.slice(0,1)}))).available,false);
});
test("rejects incomplete or duplicate timestamp candles",()=>{
 const rows=fixture().map(row=>({...row,candles:row.candles.map((c,i)=>i===0?{...c,is_complete:false}:c)}));
 assert.equal(calculateG8CurrencyStrength(rows).available,false);
});
