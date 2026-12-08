/**
 * Cross-sectional G8 currency strength from licensed, synchronized OHLC history.
 * Strength is a descriptive mean log-return contribution in basis points, not a forecast.
 */
export const G8_STRENGTH_CURRENCIES = Object.freeze(["USD","EUR","JPY","GBP","CHF","CAD","AUD","NZD"]);
const validTime = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === new Date(value).toISOString();
};
const cleanText = (value, maxLength) => typeof value === "string" && value.length > 0 &&
  value.length <= maxLength && value === value.trim() && !/[\u0000-\u001f\u007f-\u009f]/.test(value);
export function calculateG8CurrencyStrength(series, { timeframe = "1day", minPairsPerCurrency = 3, minCommonObservations = 10 } = {}) {
  if (!Array.isArray(series) || !series.length) return { available:false, reason:"No eligible pair history was supplied." };
  if (!cleanText(timeframe, 32) || !Number.isInteger(minPairsPerCurrency) || minPairsPerCurrency < 1 ||
      !Number.isInteger(minCommonObservations) || minCommonObservations < 2) {
    return { available:false, reason:"Timeframe, minimum pair coverage and observation requirements must be valid." };
  }
  const seen = new Set(), normalized = [];
  const sourceCounts = new Map(), countedPairs = new Set();
  for (const item of series) {
    if (!item || typeof item.pair !== "string" || !/^[A-Z]{6}$/.test(item.pair) ||
        item.timeframe !== timeframe || !Array.isArray(item.candles)) continue;
    const base=item.pair.slice(0,3), quote=item.pair.slice(3,6);
    if (!G8_STRENGTH_CURRENCIES.includes(base) || !G8_STRENGTH_CURRENCIES.includes(quote) || base===quote ||
        !cleanText(item.source,120) || !cleanText(item.source_symbol,80) || item.timezone !== "UTC" || countedPairs.has(item.pair)) continue;
    countedPairs.add(item.pair);
    sourceCounts.set(item.source,(sourceCounts.get(item.source)||0)+1);
  }
  const rankedSources=[...sourceCounts.entries()].sort((a,b)=>b[1]-a[1]);
  const sourceTotal=rankedSources.reduce((sum,row)=>sum+row[1],0);
  if (!rankedSources.length || (rankedSources.length>1 && rankedSources[0][1] <= sourceTotal/2)) {
    return {available:false,reason:"Provider source provenance is mixed without one strict majority source.",eligiblePairCount:0};
  }
  const commonSource=rankedSources[0][0];
  for (const item of series) {
    if (!item || typeof item.pair !== "string" || !/^[A-Z]{6}$/.test(item.pair) ||
        item.timeframe !== timeframe || !Array.isArray(item.candles)) continue;
    const base=item.pair.slice(0,3), quote=item.pair.slice(3,6);
    if (!G8_STRENGTH_CURRENCIES.includes(base) || !G8_STRENGTH_CURRENCIES.includes(quote) || base===quote || seen.has(item.pair)) continue;
    if (!cleanText(item.source,120) || !cleanText(item.source_symbol,80) || item.timezone !== "UTC" || item.source !== commonSource) continue;
    seen.add(item.pair);
    const byTime=new Map();
    let invalidSeries = false;
    for (const candle of item.candles) {
      const time=candle?.time ?? candle?.open_time ?? candle?.datetime;
      const close=Number(candle?.close);
      if (candle?.is_complete !== true || candle?.timezone !== "UTC" || !validTime(time) ||
          !Number.isFinite(close) || close<=0) { invalidSeries = true; break; }
      const key=new Date(time).toISOString();
      if (byTime.has(key)) { invalidSeries = true; break; }
      byTime.set(key,close);
    }
    if (invalidSeries) continue;
    const rows=[...byTime.entries()].sort((a,b)=>Date.parse(a[0])-Date.parse(b[0]));
    if(rows.length>=2) normalized.push({pair:item.pair,base,quote,sourceSymbol:item.source_symbol,rows});
  }
  if(normalized.length<12) return {available:false,reason:"At least 12 distinct eligible G8 pairs with valid completed, provenance-stamped history from one source are required.",eligiblePairCount:normalized.length};
  if (new Set(normalized.map(item=>item.sourceSymbol)).size !== normalized.length) {
    return {available:false,reason:"Each G8 pair must map to a distinct provider source symbol.",eligiblePairCount:normalized.length};
  }
  const common=[...normalized[0].rows.map(row=>row[0])].filter(time=>normalized.every(item=>item.rows.some(row=>row[0]===time)));
  if(common.length<minCommonObservations) return {available:false,reason:"Pair histories share only "+common.length+" exact UTC timestamps; at least "+minCommonObservations+" are required.",eligiblePairCount:normalized.length,commonObservationCount:common.length};
  const startAt=common[0],endAt=common[common.length-1];
  if(startAt===endAt) return {available:false,reason:"The synchronized observation window is empty."};
  const history=[];
  let pairReturns=[];
  for(const timestamp of common){
    const contributions=Object.fromEntries(G8_STRENGTH_CURRENCIES.map(code=>[code,[]]));
    const pointPairs=[];
    for(const item of normalized){
      const map=new Map(item.rows),start=map.get(startAt),current=map.get(timestamp);
      if(!(start>0&&current>0)) continue;
      const bps=Math.log(current/start)*10000;
      if(!Number.isFinite(bps)) continue;
      contributions[item.base].push(bps);
      contributions[item.quote].push(-bps);
      if(timestamp===endAt)pointPairs.push({pair:item.pair,returnBps:bps});
    }
    const sparse=G8_STRENGTH_CURRENCIES.filter(code=>contributions[code].length<minPairsPerCurrency);
    if(sparse.length) return {available:false,reason:"Insufficient pair coverage for: "+sparse.join(", ")+". Each currency needs at least "+minPairsPerCurrency+" independent pair observations.",eligiblePairCount:normalized.length,startAt,endAt,coverage:Object.fromEntries(G8_STRENGTH_CURRENCIES.map(code=>[code,contributions[code].length]))};
    const raw=G8_STRENGTH_CURRENCIES.map(code=>({currency:code,rawBps:contributions[code].reduce((a,b)=>a+b,0)/contributions[code].length,pairCount:contributions[code].length}));
    const centre=raw.reduce((sum,row)=>sum+row.rawBps,0)/raw.length;
    const ranked=raw.map(row=>({...row,strengthBps:row.rawBps-centre})).sort((a,b)=>b.strengthBps-a.strengthBps);
    history.push({time:timestamp,eligiblePairCount:normalized.length,ranked});
    if(timestamp===endAt)pairReturns=pointPairs;
  }
  const ranked=history[history.length-1].ranked;
  const retrievalTimes=series.flatMap(item=>(item?.candles||[]).map(candle=>candle?.retrieved_at)).filter(value=>typeof value==="string"&&validTime(value)).sort();
  return {available:true,timeframe,startAt,endAt,lookbackObservations:common.length,eligiblePairCount:pairReturns.length,method:"Historical cumulative mean signed natural-log return per currency, centered to a zero-mean G8 basket at every common UTC observation; pair directions are respected. Descriptive relative performance, not a forecast.",source:commonSource,latestObservationAt:endAt,retrievedAt:retrievalTimes.length?retrievalTimes[retrievalTimes.length-1]:null,history,ranked,pairReturns};
}
