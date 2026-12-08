import test from "node:test";
import assert from "node:assert/strict";
import { parseEcbCsvHistory } from "../src/intelligence-provider-history.mjs";
test("parses ECB CSV history into ascending dated numeric observations",()=>{
 const csv='KEY,TIME_PERIOD,OBS_VALUE\nEXR.D.USD.EUR.SP00.A,2026-11-27,1.1582\nEXR.D.USD.EUR.SP00.A,2026-11-25,1.1540\n';
 assert.deepEqual(parseEcbCsvHistory(csv),[{date:"2026-11-25",value:1.154},{date:"2026-11-27",value:1.1582}]);
});
test("handles quoted cells, escaped quotes, and a UTF-8 BOM",()=>{
 const csv='\uFEFFKEY,LABEL,TIME_PERIOD,OBS_VALUE\nseries,"USD, per EUR",2026-11-27,1.1582\nseries,"USD ""reference""",2026-11-28,1.16';
 assert.deepEqual(parseEcbCsvHistory(csv).map(row=>row.date),["2026-11-27","2026-11-28"]);
});
test("drops missing, malformed, non-numeric and duplicate observations without filling gaps",()=>{
 const csv='TIME_PERIOD,OBS_VALUE\n2026-11-27,1.15\n2026-11-27,9.99\n2026-11-28,\nnot-a-date,1.2\n2026-11-29,NaN\n2026-11-30,1.17';
 assert.deepEqual(parseEcbCsvHistory(csv),[{date:"2026-11-27",value:1.15},{date:"2026-11-30",value:1.17}]);
});
test("returns no rows when required columns are missing",()=>assert.deepEqual(parseEcbCsvHistory("DATE,VALUE\n2026-11-27,1.15"),[]));
