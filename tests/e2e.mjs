// E2E: offline works, nothing leaves the device, Wire payload has no PII. Run: npm run build && node tests/e2e.mjs
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const srv = spawn("npx", ["vite", "preview", "--port", "4173", "--strictPort"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2500));
const PII = ["Ahmad Faizal", "Hassan", "Zainab", "Omar", "900101-14-5678", "900101145678", "012-345 6789", "750315-03-1234", "Siti Aminah", "Roslan bin Ahmad"];
let fail = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const b = await chromium.launch(); const ctx = await b.newContext(); const page = await ctx.newPage();
const external = []; page.on("request", (r) => { if (!r.url().startsWith("http://localhost")) external.push(r.url()); });
await page.goto("http://localhost:4173/");
await page.evaluate(() => window.__siagaWarm); // document readers pre-loaded while still online
await ctx.setOffline(true);
await page.click("#s1");
await page.waitForFunction(() => document.querySelectorAll(".card[class*=u]").length >= 6, null, { timeout: 15000 });
const n = await page.locator(".card[class*=u]").count();
ok(n >= 6, `offline: ${n} reports extracted and saved with no network`);
ok(await page.locator(".card.u5").count() >= 2, "triage: critical reports flagged urgency 5");
await page.fill("#txt", "Mr Ahmad Faizal bin Hassan and Mrs Zainab binti Omar are trapped in Kampung Baru, a boat is needed.\n\nWater is rising in Kampung Lama, 4 people need to evacuate.");
await page.click("#add");
await page.waitForFunction(() => document.querySelectorAll(".card[class*=u]").length >= 8, null, { timeout: 15000 });
await page.click("nav button[data-k=daftar]"); await page.click("#ld");
await page.waitForSelector("text=Siti Aminah");
await page.click("nav button[data-k=sitrep]");
const wire = await page.locator("pre").first().innerText();
ok(PII.every((p) => !wire.includes(p)), "canary: 0 PII values in Wire payload (registered AND unregistered names)");
ok(/\[NRIC_\d+\]/.test(wire) && /\[NAME_\d+\]/.test(wire), "payload uses tokens");
ok(wire.includes("Kg Tok Bali"), "place name with a title word is kept");
ok(await page.locator("text=PASS").count() === 1, "leakCheck passes");
// Import: PDF and Word are read on the device (offline), paragraphs become separate reports, scanned PDF gives a clear message
await page.click("nav button[data-k=laporan]");
await page.setInputFiles("#file", "tests/fixtures/import-sample.docx");
await page.waitForFunction(() => document.getElementById("txt").value.includes("dialysis"), null, { timeout: 15000 });
let v = await page.inputValue("#txt");
ok(v.includes("\n\n") && v.includes("Kampung Baru"), "import .docx: text read offline, paragraphs separated by a blank line");
await page.setInputFiles("#file", "tests/fixtures/import-sample.pdf");
await page.waitForFunction(() => document.getElementById("txt").value.includes("dialysis") && document.getElementById("txt").value !== "", null, { timeout: 20000 });
v = await page.inputValue("#txt");
ok(v.split("\n\n").length === 2 && v.includes("Kampung Baru") && v.includes("900101-14-5678"), "import .pdf: text read offline, 2 paragraphs (PII still present locally, masked later)");
await page.setInputFiles("#file", "tests/fixtures/import-empty.pdf");
await page.waitForFunction(() => document.getElementById("msg").textContent.includes("No selectable text"), null, { timeout: 15000 }).catch(() => {});
ok((await page.textContent("#msg")).includes("No selectable text"), "import scanned/empty .pdf offline: clear message, no crash")
ok(external.length === 0, `0 outbound requests (${external.length})`);
await b.close(); srv.kill(); process.exit(fail ? 1 : 0);
