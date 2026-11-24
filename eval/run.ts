// Reproducible eval of the deterministic rule extractor (offline baseline and safety floor).
// Run: npx vite-node eval/run.ts   (add "ms" for the secondary Malay set)
//   (Nano accuracy is measured separately in a browser; see eval/RESULTS.md)
import { readFileSync } from "node:fs";
const ms = process.argv.includes("ms");
const data: { t: string; hazard: string; people: number | null; vuln: string[]; needs: string[]; urg: number }[] = JSON.parse(readFileSync(new URL(ms ? "./reports_ms.json" : "./reports.json", import.meta.url), "utf8"));
import { ruleExtract } from "../src/triage/rules";

let hz = 0, ppl = 0, pplN = 0, u0 = 0, u1 = 0, uLow = 0;
let vtp = 0, vfp = 0, vfn = 0, ntp = 0, nfp = 0, nfn = 0;
const misses: string[] = [];
for (const d of data) {
  const r = ruleExtract(d.t);
  if (r.hazard === d.hazard) hz++; else misses.push(`hazard: "${d.t.slice(0, 60)}..." expected ${d.hazard}, got ${r.hazard}`);
  if (d.people !== null) { pplN++; if (r.people_affected === d.people) ppl++; }
  if (r.urgency === d.urg) u0++;
  if (Math.abs(r.urgency - d.urg) <= 1) u1++;
  if (r.urgency < d.urg - 1) uLow++;
  for (const v of d.vuln) (r.vulnerable as string[]).includes(v) ? vtp++ : vfn++;
  for (const v of r.vulnerable) if (!(d.vuln as string[]).includes(v)) vfp++;
  for (const n of d.needs) (r.needs as string[]).includes(n) ? ntp++ : nfn++;
  for (const n of r.needs) if (!(d.needs as string[]).includes(n)) nfp++;
}
const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + "%" : "n/a");
console.log(`N = ${data.length}`);
console.log(`hazard accuracy        ${pct(hz, data.length)} (${hz}/${data.length})`);
console.log(`people_affected exact  ${pct(ppl, pplN)} (${ppl}/${pplN})`);
console.log(`vulnerable P / R       ${pct(vtp, vtp + vfp)} / ${pct(vtp, vtp + vfn)}`);
console.log(`needs P / R            ${pct(ntp, ntp + nfp)} / ${pct(ntp, ntp + nfn)}`);
console.log(`urgency exact          ${pct(u0, data.length)}`);
console.log(`urgency within +-1     ${pct(u1, data.length)}`);
console.log(`urgency under-triaged by 2+  ${uLow}`);
misses.forEach((m) => console.log("MISS " + m));
