import { all, clear, put, uid } from "./storage";
import { splitReports } from "./splitReports";
import { parseCsv } from "./csv";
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
let lastSitrep = "";
const view = document.getElementById("view")!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const online = () => navigator.onLine && !simOffline;

function badges() {
  const n = document.getElementById("net")!, a = document.getElementById("nano")!;
  n.textContent = online() ? "Online" : "Offline · everything on-device";
  n.className = "badge " + (online() ? "b-ok" : "b-warn");
  a.textContent = nanoState === "ready" ? "On-device AI ready" : nanoState === "failed" ? "On-device AI unavailable · limited mode" : "On-device AI not started";
  a.className = "badge " + (nanoState === "ready" ? "b-ok" : nanoState === "failed" ? "b-bad" : "b-warn");
}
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

let job: { i: number; n: number; t1: number; stop: boolean } | null = null;
let timer: number | undefined;
const progressHtml = () => job
  ? `<div class="progress"><span class="spin" aria-hidden="true"></span><span>Analysing report <b>${job.i}</b> of <b>${job.n}</b> on this device…
     <b id="el">${Math.round((Date.now() - job.t1) / 1000)} s</b></span><button class="sec" id="stop">Stop</button></div>
     <div class="mut">Gemini Nano runs on your computer, so this takes a few seconds per report. The first report is slowest because Chrome loads the model into memory.</div>`
  : "";
async function runBatch(texts: string[]) {
  if (job || !texts.length) return;
  job = { i: 0, n: texts.length, t1: Date.now(), stop: false };
  timer = window.setInterval(() => { const el = document.getElementById("el"); if (el && job) el.textContent = Math.round((Date.now() - job.t1) / 1000) + " s"; }, 500);
  try {
    for (const t of texts) {
      if (job.stop) break;
      job.i++; job.t1 = Date.now();
      await renderLaporan();
      const r = await extractReport(t);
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
    <div class="mut">Free text, English recommended. Separate several reports with a blank line.</div>
    <textarea id="txt" placeholder="e.g. Water rising fast in Kampung Pahi, 12 people trapped on a roof, one baby. Boat needed urgently."></textarea>
    <div class="btnrow">
      <button class="act" id="add" ${job ? "disabled" : ""}>Analyse &amp; save</button>
      <button class="sec" id="imp" ${job ? "disabled" : ""}>Import .txt</button><input id="file" type="file" accept=".txt,.md,.csv" hidden />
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
  fileEl.onchange = async () => { const f = fileEl.files?.[0]; if (f) { (document.getElementById("txt") as HTMLTextAreaElement).value = await f.text(); msg.textContent = `Loaded ${f.name}. Press "Analyse & save".`; } };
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
  <section class="panel"><h2>Situation report</h2><pre id="out">${esc(lastSitrep) || "(not generated yet)"}</pre></section>`;
  document.getElementById("go")!.onclick = async () => {
    const out = document.getElementById("out")!; out.textContent = "Generating...";
    try { lastSitrep = (await sitrep(payload, vault)).text; } catch (e) { lastSitrep = "Error: " + (e as Error).message; }
    out.textContent = lastSitrep;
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
  document.getElementById("nn")!.onclick = async () => {
    const p = document.getElementById("np")!;
    try { await initOnDevice((x) => (p.textContent = ` ${Math.round(x * 100)}%`)); nanoState = "ready"; p.textContent = " ready"; }
    catch (e) {
      nanoState = "failed";
      const m = (e as Error).message;
      p.textContent = !firebaseConfigured() || /no-api-key|apiKey/i.test(m)
        ? " Firebase config is missing. Create .env.local with your Firebase web config (see docs/SETUP_FIREBASE.md), then restart ./run.sh."
        : " failed: " + m;
    }
    badges();
  };
  document.getElementById("so")!.onclick = () => { simOffline = !simOffline; badges(); renderStatus(); };
}

function render() { ({ laporan: renderLaporan, daftar: renderDaftar, sitrep: renderSitrep, status: renderStatus } as Record<string, () => void>)[tab](); }
badges(); nav(); render();
