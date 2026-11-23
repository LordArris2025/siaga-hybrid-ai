import { all, clear, put, uid } from "./storage";
import { extractReport, buildPayload, sitrep, initOnDevice, firebaseConfigured, type Route } from "./ai/client";
import type { FieldReport } from "./triage/schema";
import { Vault } from "./privacy/vault";
import flood from "../samples/flood.json";
import landslide from "../samples/landslide.json";
import quake from "../samples/quake.json";

interface Stored { id: string; at: number; text: string; report: FieldReport; route: Route; note?: string; names?: string[] }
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
  n.textContent = online() ? "ONLINE" : "OFFLINE · everything on-device";
  n.className = "badge " + (online() ? "b-ok" : "b-warn");
  a.textContent = nanoState === "ready" ? "Nano: ready" : nanoState === "failed" ? "Nano: unavailable · limited mode" : "Nano: not started";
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

const routeLabel = (r: Route) => (r === "on_device" ? "on-device (Nano)" : r === "rules" ? "rules (limited mode)" : "cloud");

async function renderLaporan() {
  const items = (await all<Stored>("reports")).sort((a, b) => b.report.urgency - a.report.urgency || b.at - a.at);
  view.innerHTML = `
  <div class="card"><b>New field report</b>
    <textarea id="txt" placeholder="Type a free-text field report (Malay or English)..."></textarea>
    <button class="act" id="add">Analyse &amp; save</button>
    <button class="sec" id="s1">Load flood sample</button><button class="sec" id="s2">Load landslide sample</button><button class="sec" id="s3">Load quake sample</button>
    <button class="sec" id="clr">Clear</button><div id="msg" class="mut"></div></div>
  <h3>Priority board (${items.length})</h3>
  ${items.map((i) => `<div class="card u${i.report.urgency}"><b>Urgency ${i.report.urgency}</b> · ${esc(i.report.hazard)} · ${esc(i.report.location_text || "location not stated")}
    ${i.report.people_affected != null ? ` · ${i.report.people_affected} people` : ""}<br>
    ${[...i.report.needs, ...i.report.vulnerable].map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
    <div class="mut">Processed: ${routeLabel(i.route)}${i.note ? " · " + esc(i.note) : ""}</div>
    <div class="mut">Evidence: "${esc(i.report.evidence_quote)}"</div></div>`).join("") || `<p class="mut">No reports yet. Load a synthetic sample to try it.</p>`}`;
  const msg = document.getElementById("msg")!;
  const submit = async (text: string) => {
    msg.textContent = "Processing...";
    const r = await extractReport(text);
    await put<Stored>("reports", { id: uid(), at: Date.now(), text, report: r.report, route: r.route, note: r.note, names: r.names });
    msg.textContent = ""; renderLaporan();
  };
  document.getElementById("add")!.onclick = async () => { const t = (document.getElementById("txt") as HTMLTextAreaElement).value.trim(); if (t) await submit(t); };
  const load = (arr: string[]) => async () => { for (const t of arr) await submit(t); };
  document.getElementById("s1")!.onclick = load(flood.reports);
  document.getElementById("s2")!.onclick = load(landslide.reports);
  document.getElementById("s3")!.onclick = load(quake.reports);
  document.getElementById("clr")!.onclick = async () => { await clear("reports"); renderLaporan(); };
}

async function renderDaftar() {
  const people = await all<Person>("registry");
  people.forEach((p) => vault.registerName(p.name));
  view.innerHTML = `
  <div class="card"><b>Shelter register</b> <span class="mut">(stored on this device only; use FICTIONAL data)</span>
    <div class="row"><input id="n" placeholder="Name" /><input id="ic" placeholder="NRIC" /><input id="tl" placeholder="Phone" /><input id="kh" placeholder="Special condition" /></div>
    <button class="act" id="ad">Add</button><button class="sec" id="ld">Load sample register</button><button class="sec" id="cl">Clear</button></div>
  ${people.map((p) => `<div class="card"><b>${esc(p.name)}</b> · ${esc(p.nric)} · ${esc(p.phone)} · ${esc(p.special)}</div>`).join("") || `<p class="mut">No records.</p>`}`;
  const v = (id: string) => (document.getElementById(id) as HTMLInputElement).value.trim();
  document.getElementById("ad")!.onclick = async () => { if (!v("n")) return; await put<Person>("registry", { id: uid(), name: v("n"), nric: v("ic"), phone: v("tl"), special: v("kh") }); renderDaftar(); };
  document.getElementById("ld")!.onclick = async () => { for (const p of flood.registry) await put<Person>("registry", { id: uid(), ...p }); renderDaftar(); };
  document.getElementById("cl")!.onclick = async () => { await clear("registry"); renderDaftar(); };
}

async function renderSitrep() {
  const people = await all<Person>("registry");
  people.forEach((p) => vault.registerName(p.name));
  const reports = await all<Stored>("reports");
  reports.forEach((r) => r.names?.forEach((n) => vault.registerName(n))); // names learned when each report was saved
  const { payload, leak } = buildPayload(reports.map((r) => r.text), vault);
  view.innerHTML = `
  <div class="card"><b>Wire view: exactly what would leave this device</b>
    <p class="mut">Personal data has been replaced by tokens. The original text stays on the device.</p>
    <pre>${esc(payload) || "(no reports)"}</pre>
    <div class="${leak.ok ? "ok" : "bad"}">leakCheck: ${leak.ok ? "PASS, 0 PII detected" : "BLOCKED: " + esc(leak.findings.join("; "))}</div>
    <button class="act" id="go" ${!reports.length || !leak.ok || !online() || !firebaseConfigured() ? "disabled" : ""}>I approve: send to cloud &amp; generate sitrep</button>
    <div class="mut">${!online() ? "Offline: cloud sitrep waits for a connection." : !firebaseConfigured() ? "Firebase is not configured (.env.local)." : ""}</div></div>
  <div class="card"><b>Sitrep</b><pre id="out">${esc(lastSitrep) || "(not generated yet)"}</pre></div>`;
  document.getElementById("go")!.onclick = async () => {
    const out = document.getElementById("out")!; out.textContent = "Generating...";
    try { lastSitrep = (await sitrep(payload, vault)).text; } catch (e) { lastSitrep = "Error: " + (e as Error).message; }
    out.textContent = lastSitrep;
  };
}

function renderStatus() {
  view.innerHTML = `
  <div class="card"><b>Gemini Nano (on-device)</b>
    <p class="mut">Desktop Chrome only. A user click is required to download the model.</p>
    <button class="act" id="nn">Start Nano</button><span id="np" class="mut"></span></div>
  <div class="card"><b>Network outage simulation</b> <p class="mut">For demos; DevTools Network → Offline also works.</p>
    <button class="act" id="so">${simOffline ? "Reconnect" : "Disconnect"}</button></div>
  <div class="card mut">Firebase: ${firebaseConfigured() ? "configured" : "not configured (rules mode only)"} · Siaga is a contest prototype, not a substitute for the authorities. All demo data is synthetic.</div>`;
  document.getElementById("nn")!.onclick = async () => {
    const p = document.getElementById("np")!;
    try { await initOnDevice((x) => (p.textContent = ` ${Math.round(x * 100)}%`)); nanoState = "ready"; p.textContent = " ready"; }
    catch (e) { nanoState = "failed"; p.textContent = " failed: " + (e as Error).message; }
    badges();
  };
  document.getElementById("so")!.onclick = () => { simOffline = !simOffline; badges(); renderStatus(); };
}

function render() { ({ laporan: renderLaporan, daftar: renderDaftar, sitrep: renderSitrep, status: renderStatus } as Record<string, () => void>)[tab](); }
badges(); nav(); render();
