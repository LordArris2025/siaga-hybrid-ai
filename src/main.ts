import { all, clear, put, uid } from "./storage";
import { splitReports } from "./splitReports";
import { parseCsv } from "./csv";
import { extractText, warmUp, ACCEPT } from "./docImport";
import { extractReport, buildPayload, sitrep, initOnDevice, firebaseConfigured, type Route } from "./ai/client";
import type { FieldReport } from "./triage/schema";
import { Vault } from "./privacy/vault";
import flood from "../samples/flood.json";
import landslide from "../samples/landslide.json";
import quake from "../samples/quake.json";

interface Stored { id: string; at: number; text: string; report: FieldReport; route: Route; note?: string; names?: string[]; ms?: number; timing?: { extract: number; names: number } }
interface Person { id: string; name: string; nric: string; phone: string; special: string }

const vault = new Vault(); // RAM only
let tab = "laporan";
let simOffline = false;
let nanoState: "idle" | "ready" | "failed" = "idle";
let nanoBusy = false, nanoPct = -1, nanoNote = "";
let lastSitrep = "";
const view = document.getElementById("view")!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const online = () => navigator.onLine && !simOffline;

function badges() {
  const n = document.getElementById("net")!, nb = document.getElementById("nanoBtn") as HTMLButtonElement;
  n.textContent = online() ? "Online" : "Offline · everything on-device";
  n.className = "badge " + (online() ? "b-ok" : "b-warn");
  if (nanoState === "ready") { nb.textContent = "✓ On-device AI ready"; nb.className = "nanobtn ready"; nb.disabled = true; }
  else if (nanoBusy) { nb.textContent = nanoPct >= 0 ? `Starting on-device AI… ${nanoPct}%` : "Starting on-device AI…"; nb.className = "nanobtn busy"; nb.disabled = true; }
  else if (nanoState === "failed") { nb.textContent = "On-device AI unavailable · limited mode. Retry"; nb.className = "nanobtn bad"; nb.disabled = false; }
  else { nb.textContent = "▶ Start on-device AI (Gemini Nano)"; nb.className = "nanobtn"; nb.disabled = false; }
  nb.title = "Gemini Nano runs reports on this device. Chrome needs one click to start it.";
  const p = document.getElementById("np");
  if (p) p.innerHTML = nanoBusy ? ` <span class="spin sm" aria-hidden="true"></span> ${nanoPct >= 0 ? `Downloading the on-device model: ${nanoPct}%` : "Starting Gemini Nano… the first time Chrome may download the model (this can take several minutes)."}` : esc(nanoNote);
  const sb = document.getElementById("nn") as HTMLButtonElement | null; if (sb) sb.disabled = nanoBusy || nanoState === "ready";
}
/** Start Gemini Nano. auto=true is the silent attempt at page load: Chrome only allows it when the model is already downloaded, and any refusal is ignored (the button stays). */
async function startNano(auto = false) {
  if (nanoBusy || nanoState === "ready") return;
  nanoBusy = true; nanoPct = -1; nanoNote = ""; badges();
  try { await initOnDevice((x) => { nanoPct = Math.round(x * 100); badges(); }); nanoState = "ready"; nanoNote = " ✓ ready: Gemini Nano is running on this device"; }
  catch (e) {
    if (auto) { nanoState = "idle"; nanoNote = ""; }
    else {
      nanoState = "failed";
      const m = (e as Error).message;
      nanoNote = !firebaseConfigured() || /no-api-key|apiKey/i.test(m)
        ? " Firebase config is missing. Create .env.local with your Firebase web config (see docs/SETUP_FIREBASE.md), then restart ./run.sh."
        : " failed: " + m;
    }
  }
  nanoBusy = false; nanoPct = -1; badges();
}
document.getElementById("nanoBtn")!.onclick = () => { void startNano(false); };
window.addEventListener("online", () => { badges(); render(); });
window.addEventListener("offline", () => { badges(); render(); });

const TABS: [string, string][] = [["laporan", "Reports"], ["daftar", "Shelter register"], ["sitrep", "Sitrep & Wire"], ["status", "Status"]];
function nav() {
  const el = document.getElementById("tabs")!;
  el.innerHTML = TABS.map(([k, l]) => `<button data-k="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("");
  el.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { tab = (b as HTMLElement).dataset.k!; nav(); render(); }));
}

const ICON: Record<string, string> = {
  flood: '<path d="M3 8c2 0 2-1.5 4.5-1.5S10 8 12 8s2-1.5 4.5-1.5S19 8 21 8M3 13c2 0 2-1.5 4.5-1.5S10 13 12 13s2-1.5 4.5-1.5S19 13 21 13M3 18c2 0 2-1.5 4.5-1.5S10 18 12 18s2-1.5 4.5-1.5S19 18 21 18"/>',
  landslide: '<path d="M3 19l6-11 4 6 2-3 6 8z"/><path d="M5 5l2 1M9 3l1 2"/>',
  earthquake: '<path d="M2 12h4l2-6 4 12 3-9 2 3h5"/>',
  other: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16v.5"/>',
};
const TAGNAME: Record<string, string> = { oku: "disability", elderly: "elderly", infant: "infant", pregnant: "pregnant" };
const hazIcon = (h: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[h] ?? ICON.other}</svg>`;
const ULABEL: Record<number, string> = { 5: "Critical", 4: "High", 3: "Elevated", 2: "Moderate", 1: "Low" };
const routeLabel = (r: Route) => (r === "on_device" ? "on-device (Nano)" : r === "rules" ? "rules (limited mode)" : "cloud");

type Step = { key: string; label: string };
const STEPS_REPORT: Step[] = [
  { key: "read", label: "Reading the report" },
  { key: "extract", label: "Gemini Nano (on this device) is extracting the facts" },
  { key: "validate", label: "Checking the AI output against the safety rules" },
  { key: "names", label: "Finding personal names so they can be masked" },
  { key: "save", label: "Saving to the priority board" },
];
const STEPS_SITREP: Step[] = [
  { key: "mask", label: "Personal data masked on this device" },
  { key: "leak", label: "Final leakCheck before anything is sent" },
  { key: "cloud", label: "Sending masked text to Gemini (App Check verified) and waiting for the report" },
  { key: "done", label: "Situation report received" },
];
/** Checklist: finished steps get a tick, the current step a spinner, the rest are dimmed. */
function stepsHtml(steps: Step[], active: string, detail?: string, failed = false): string {
  const ai = steps.findIndex((s) => s.key === active);
  return `<ol class="steps">${steps.map((s, i) => {
    const st = failed && i === ai ? "bad" : i < ai || (s.key === "done" && ai === i) ? "done" : i === ai ? "act" : "todo";
    const mark = st === "done" ? "✓" : st === "bad" ? "!" : st === "act" ? `<span class="spin sm" aria-hidden="true"></span>` : "";
    return `<li class="${st}"><span class="mk">${mark}</span><span>${esc(s.label)}${i === ai && detail ? ` <i>(${esc(detail)})</i>` : ""}</span></li>`;
  }).join("")}</ol>`;
}
/** Minimal, safe markdown for the Gemini report: escape first, then headings, bold, italics and bullets. */
function mdToHtml(src: string): string {
  const inl = (t: string) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\n]+?)\*(?=[\s).,;:]|$)/g, "$1<i>$2</i>");
  let html = "", inList = false;
  for (const raw of src.split("\n")) {
    const line = raw.trimEnd(), li = line.match(/^\s*[*-]\s+(.*)$/), h = line.match(/^#{1,4}\s+(.*)$/);
    if (li) { if (!inList) { html += "<ul>"; inList = true; } html += `<li>${inl(li[1])}</li>`; continue; }
    if (inList) { html += "</ul>"; inList = false; }
    if (h) html += `<h4>${inl(h[1])}</h4>`; else if (line.trim()) html += `<p>${inl(line)}</p>`;
  }
  return html + (inList ? "</ul>" : "");
}

let job: { i: number; n: number; t1: number; stop: boolean; stage: string; detail?: string } | null = null;
let timer: number | undefined;
const progressHtml = () => job
  ? `<div class="progress"><span class="spin" aria-hidden="true"></span><span>Analysing report <b>${job.i}</b> of <b>${job.n}</b> on this device…
     <b id="el">${Math.round((Date.now() - job.t1) / 1000)} s</b></span><button class="sec" id="stop">Stop</button></div>
     ${stepsHtml(STEPS_REPORT, job.stage, job.detail)}
     <div class="mut">Gemini Nano runs on your computer, so this takes a few seconds per report. The first report is slowest because Chrome loads the model into memory.</div>`
  : "";
function refreshProgress() {
  const m = document.getElementById("msg");
  if (!m || !job) return;
  m.innerHTML = progressHtml();
  document.getElementById("stop")?.addEventListener("click", () => { if (job) job.stop = true; });
}
async function runBatch(texts: string[]) {
  if (job || !texts.length) return;
  job = { i: 0, n: texts.length, t1: Date.now(), stop: false, stage: "read" };
  timer = window.setInterval(() => { const el = document.getElementById("el"); if (el && job) el.textContent = Math.round((Date.now() - job.t1) / 1000) + " s"; }, 500);
  try {
    for (const t of texts) {
      if (job.stop) break;
      job.i++; job.t1 = Date.now(); job.stage = "read"; job.detail = undefined;
      await renderLaporan();
      const r = await extractReport(t, (k, d) => { if (job) { job.stage = k; job.detail = d; refreshProgress(); } });
      if (job) { job.stage = "save"; job.detail = undefined; refreshProgress(); }
      await put<Stored>("reports", { id: uid(), at: Date.now(), text: t, report: r.report, route: r.route, note: r.note, names: r.names, timing: r.timing, ms: Date.now() - job.t1 });
    }
  } finally { window.clearInterval(timer); job = null; await renderLaporan(); }
}

async function renderLaporan() {
  const items = (await all<Stored>("reports")).sort((a, b) => b.report.urgency - a.report.urgency || b.at - a.at);
  const crit = items.filter((i) => i.report.urgency >= 5).length, high = items.filter((i) => i.report.urgency === 4).length;
  const ppl = items.reduce((t, i) => t + (i.report.people_affected ?? 0), 0);
  view.innerHTML = `
  <div class="stats">
    <div class="stat"><div class="n">${items.length}</div><div class="l">Reports received</div></div>
    <div class="stat crit"><div class="n">${crit}</div><div class="l">Critical (urgency 5)</div></div>
    <div class="stat high"><div class="n">${high}</div><div class="l">High (urgency 4)</div></div>
    <div class="stat"><div class="n">${ppl}</div><div class="l">People affected (stated)</div></div>
  </div>
  <section class="panel"><h2>New field report</h2>
    <div class="mut">Paste text, or import a PDF, Word (.docx) or text file (read on this device, never uploaded). English recommended. Separate several reports with a blank line.</div>
    <textarea id="txt" placeholder="e.g. Water rising fast in Kampung Pahi, 12 people trapped on a roof, one baby. Boat needed urgently."></textarea>
    <div class="btnrow">
      <button class="act" id="add" ${job ? "disabled" : ""}>Analyse &amp; save</button>
      <button class="sec" id="imp" ${job ? "disabled" : ""}>Import file (PDF, Word, .txt)</button><input id="file" type="file" accept="${ACCEPT}" hidden />
      <span class="sep"></span>
      <button class="sec" id="s1" ${job ? "disabled" : ""}>Flood sample</button><button class="sec" id="s2" ${job ? "disabled" : ""}>Landslide sample</button><button class="sec" id="s3" ${job ? "disabled" : ""}>Quake sample</button>
      <span class="sep"></span>
      <button class="sec" id="clr" ${job ? "disabled" : ""}>Clear all</button></div>
    <div id="msg" class="mut">${progressHtml()}</div></section>
  <h3>Priority board <span class="count">${items.length}</span></h3>
  ${items.map((i) => `<article class="card u${i.report.urgency}">
    <div class="ch"><span class="pill p${i.report.urgency}">${ULABEL[i.report.urgency] ?? "Urgency " + i.report.urgency} · ${i.report.urgency}</span>
      <span class="hz">${hazIcon(i.report.hazard)}${esc(i.report.hazard)}</span>
      <span class="loc">${esc(i.report.location_text || "location not stated")}${i.report.people_affected != null ? " · " + i.report.people_affected + " people" : ""}</span></div>
    <div class="tags">${[...i.report.needs, ...i.report.vulnerable].map((t) => i.report.unconfirmed?.includes(t) ? `<span class="tag ai" title="Suggested by the on-device AI only; not confirmed by the rules">${esc(TAGNAME[t] ?? t)} ?</span>` : `<span class="tag">${esc(TAGNAME[t] ?? t)}</span>`).join("")}</div>
    <div class="ev">"${esc(i.report.evidence_quote)}"</div>
    <div class="meta">Processed: ${routeLabel(i.route)}${i.ms ? " · " + (i.ms / 1000).toFixed(1) + " s" : ""}${i.timing ? ` (extract ${(i.timing.extract / 1000).toFixed(1)} s, names ${(i.timing.names / 1000).toFixed(1)} s)` : ""}${i.report.discarded ? ` · ${i.report.discarded} unreliable AI flags ignored` : ""}${i.note ? " · " + esc(i.note) : ""}</div></article>`).join("") || `<div class="empty">No reports yet.<br>Load a synthetic sample above to see the priority board.</div>`}`;
  const msg = document.getElementById("msg")!;
  document.getElementById("stop")?.addEventListener("click", () => { if (job) job.stop = true; });
  document.getElementById("add")!.onclick = () => runBatch(splitReports((document.getElementById("txt") as HTMLTextAreaElement).value)); // several reports: separate with a blank line
  const fileEl = document.getElementById("file") as HTMLInputElement;
  document.getElementById("imp")!.onclick = () => fileEl.click();
  fileEl.onchange = async () => {
    const f = fileEl.files?.[0]; fileEl.value = ""; if (!f) return;
    msg.textContent = `Reading ${f.name} on this device...`;
    try { (document.getElementById("txt") as HTMLTextAreaElement).value = await extractText(f); msg.textContent = `Loaded ${f.name}. Check the text, then press "Analyse & save".`; }
    catch (e) { msg.textContent = (e as Error).message; }
  };
  const load = (arr: string[]) => () => runBatch(arr);
  document.getElementById("s1")!.onclick = load(flood.reports);
  document.getElementById("s2")!.onclick = load(landslide.reports);
  document.getElementById("s3")!.onclick = load(quake.reports);
  document.getElementById("clr")!.onclick = async () => { await clear("reports"); renderLaporan(); };
}

async function renderDaftar() {
  const people = await all<Person>("registry");
  people.forEach((p) => vault.registerName(p.name));
  view.innerHTML = `
  <section class="panel"><h2>Shelter register</h2>
    <div class="mut">Stored on this device only. Use FICTIONAL data. Registered names are masked in every report.</div>
    <div class="row"><input id="n" placeholder="Name" /><input id="ic" placeholder="NRIC" /><input id="tl" placeholder="Phone" /><input id="kh" placeholder="Special condition" /></div>
    <div class="btnrow"><button class="act" id="ad">Add person</button><button class="sec" id="ld">Load sample register</button><button class="sec" id="impc">Import CSV</button><input id="filec" type="file" accept=".csv" hidden /><span class="sep"></span><button class="sec" id="cl">Clear all</button></div></section>
  <h3>Register <span class="count">${people.length}</span></h3>
  ${people.length ? `<div class="panel regwrap"><table class="reg"><thead><tr><th>Name</th><th>NRIC</th><th>Phone</th><th>Special condition</th></tr></thead><tbody>
    ${people.map((p) => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.nric)}</td><td>${esc(p.phone)}</td><td>${esc(p.special)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No records yet.</div>`}`;
  const v = (id: string) => (document.getElementById(id) as HTMLInputElement).value.trim();
  document.getElementById("ad")!.onclick = async () => { if (!v("n")) return; await put<Person>("registry", { id: uid(), name: v("n"), nric: v("ic"), phone: v("tl"), special: v("kh") }); renderDaftar(); };
  document.getElementById("ld")!.onclick = async () => { for (const p of flood.registry) await put<Person>("registry", { id: uid(), ...p }); renderDaftar(); };
  const fc = document.getElementById("filec") as HTMLInputElement;
  document.getElementById("impc")!.onclick = () => fc.click();
  fc.onchange = async () => {
    const f = fc.files?.[0]; if (!f) return;
    for (const r of parseCsv(await f.text())) if (r.name) await put<Person>("registry", { id: uid(), name: r.name, nric: r.nric ?? "", phone: r.phone ?? "", special: r.special ?? "" });
    renderDaftar();
  };
  document.getElementById("cl")!.onclick = async () => { await clear("registry"); renderDaftar(); };
}

async function renderSitrep() {
  const people = await all<Person>("registry");
  people.forEach((p) => vault.registerName(p.name));
  const reports = await all<Stored>("reports");
  reports.forEach((r) => r.names?.forEach((n) => vault.registerName(n))); // names learned when each report was saved
  const { payload, leak } = buildPayload(reports.map((r) => r.text), vault);
  view.innerHTML = `
  <section class="panel"><h2>Wire view: exactly what would leave this device</h2>
    <div class="mut">Personal data has been replaced by tokens. The original text never leaves the device.</div>
    <div class="flow"><span><b>1</b> Field reports</span><i>→</i><span><b>2</b> Masked on device</span><i>→</i><span><b>3</b> You approve</span><i>→</i><span><b>4</b> Cloud sitrep</span></div>
    <pre>${esc(payload) || "(no reports)"}</pre>
    <div class="gate ${leak.ok ? "ok" : "bad"}">leakCheck: ${leak.ok ? "PASS, 0 PII detected" : "BLOCKED: " + esc(leak.findings.join("; "))}</div><br>
    <button class="act" id="go" ${!reports.length || !leak.ok || !online() || !firebaseConfigured() ? "disabled" : ""}>I approve: send to cloud &amp; generate sitrep</button>
    <div class="mut">${!online() ? "Offline: the cloud sitrep waits for a connection." : !firebaseConfigured() ? "Firebase is not configured (.env.local)." : ""}</div></section>
  <section class="panel"><h2>Situation report</h2><div id="prog"></div><div id="out" class="md">${lastSitrep ? mdToHtml(lastSitrep) : '<span class="mut">(not generated yet)</span>'}</div>${lastSitrep && !lastSitrep.startsWith("Error") ? '<button class="sec" id="cp">Copy text</button>' : ""}</section>`;
  document.getElementById("cp")?.addEventListener("click", () => navigator.clipboard?.writeText(lastSitrep));
  document.getElementById("go")!.onclick = async () => {
    const out = document.getElementById("out")!, prog = document.getElementById("prog")!, go = document.getElementById("go") as HTMLButtonElement;
    go.disabled = true; out.innerHTML = ""; const t0 = Date.now();
    let cur = "mask";
    const draw = (failed = false, d?: string) => { prog.innerHTML = `<div class="progress"><span class="spin" aria-hidden="true"></span><span>Generating the situation report… <b id="el2">${Math.round((Date.now() - t0) / 1000)} s</b></span></div>` + stepsHtml(STEPS_SITREP, cur, d, failed); };
    draw();
    const tick = window.setInterval(() => { const e = document.getElementById("el2"); if (e) e.textContent = Math.round((Date.now() - t0) / 1000) + " s"; }, 500);
    try {
      lastSitrep = (await sitrep(payload, vault, (k) => { cur = k; draw(); })).text;
      prog.innerHTML = `<div class="mut">Done in ${Math.round((Date.now() - t0) / 1000)} s. Only the masked text above was sent.</div>`;
      out.innerHTML = mdToHtml(lastSitrep);
    } catch (e) {
      const m = (e as Error).message;
      lastSitrep = "Error: " + m;
      const hint = /403|app.?check|forbidden|permission/i.test(m) ? "Request refused: check that App Check is set up and this device's debug token is registered (docs/SETUP_FIREBASE.md)." : /offline|network|fetch/i.test(m) ? "No connection: try again when online." : "";
      prog.innerHTML = stepsHtml(STEPS_SITREP, cur, undefined, true);
      out.innerHTML = `<div class="gate bad">${esc(m)}</div>${hint ? `<div class="mut">${esc(hint)}</div>` : ""}`;
    } finally { window.clearInterval(tick); go.disabled = false; }
  };
}

function renderStatus() {
  view.innerHTML = `
  <section class="panel"><h2>Gemini Nano (on-device AI)</h2>
    <div class="mut">Desktop Chrome only. A click is required to download the model the first time.</div>
    <button class="act" id="nn">Start Nano</button><span id="np" class="mut"></span></section>
  <section class="panel"><h2>Network outage simulation</h2>
    <div class="mut">For demos. DevTools → Network → Offline also works.</div>
    <button class="act" id="so">${simOffline ? "Reconnect" : "Disconnect"}</button></section>
  <section class="panel"><h2>Cloud</h2>
    <div class="mut">Firebase: ${firebaseConfigured() ? "configured" : "not configured (rules mode only)"}.</div></section>`;
  document.getElementById("nn")!.onclick = () => { void startNano(false); };
  badges();
  document.getElementById("so")!.onclick = () => { simOffline = !simOffline; badges(); renderStatus(); };
}

function render() { ({ laporan: renderLaporan, daftar: renderDaftar, sitrep: renderSitrep, status: renderStatus } as Record<string, () => void>)[tab](); }
badges(); nav(); render();
if (firebaseConfigured()) void startNano(true); // silent attempt: works without a click only when the model is already on this device

// Warm the document readers shortly after start (same-origin files only), so PDF/Word import also works offline.
(window as unknown as { __siagaWarm?: Promise<void> }).__siagaWarm = new Promise((res) => setTimeout(() => (navigator.onLine ? warmUp() : Promise.resolve()).then(res), 800));
