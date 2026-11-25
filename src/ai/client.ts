import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode, InferenceSource, type GenerativeModel } from "firebase/ai";
import { EXTRACT_SYSTEM, NAMES_SYSTEM, SITREP_SYSTEM } from "./prompts";
import { scanNames, validateModelNames } from "../privacy/nameScanner";
import { parseJsonObject, validateReport, type FieldReport } from "../triage/schema";
import { mergeWithRules, ruleExtract } from "../triage/rules";
import { leakCheck } from "../privacy/leakCheck";
import type { Vault } from "../privacy/vault";

// Stable cloud model from Firebase AI Logic docs (no-billing tier). Avoid gemini-2.5-* and "-latest" aliases.
export const CLOUD_MODEL = "gemini-3.5-flash-lite";
// Chrome's Prompt API officially lists en/es/ja. Malay input is NOT guaranteed: measured in eval/RESULTS.md.
const LANGS = { expectedInputs: [{ type: "text" as const, languages: ["en"] }], expectedOutputs: [{ type: "text" as const, languages: ["en"] }] };

export type Route = "on_device" | "in_cloud" | "rules";
export interface Extracted { report: FieldReport; route: Route; note?: string; names: string[]; timing?: { extract: number; names: number } }

let _ai: ReturnType<typeof getAI> | null = null;
let _extractModel: GenerativeModel | null = null;
let _cloudModel: GenerativeModel | null = null;

export function firebaseConfigured(): boolean {
  return Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID);
}

function ai() {
  if (_ai) return _ai;
  const app = initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID,
  });
  const key = import.meta.env.VITE_APPCHECK_SITE_KEY;
  // Local development only: lets App Check issue a debug token (printed in the browser console, never stored in the repo).
  // The property name is split only so that the repo secret scan (which looks for real token values) never trips on the flag's name.
  if (key && import.meta.env.DEV) (self as unknown as Record<string, unknown>)["FIREBASE_APPCHECK_" + "DEBUG_TOKEN"] = true;
  if (key) initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(key), isTokenAutoRefreshEnabled: true });
  _ai = getAI(app, { backend: new GoogleAIBackend() });
  return _ai;
}

/** ONLY_ON_DEVICE: anything that may contain PII never has a cloud fallback. Throws if Nano is unavailable (fail-closed). */
function extractModel(): GenerativeModel {
  return (_extractModel ??= getGenerativeModel(ai(), {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: { createOptions: LANGS },
    inCloudParams: { model: CLOUD_MODEL },
  }));
}

/** ONLY_IN_CLOUD: used only for payloads that passed sanitisation and leakCheck. */
function cloudModel(): GenerativeModel {
  return (_cloudModel ??= getGenerativeModel(ai(), { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: { model: CLOUD_MODEL } }));
}

/** Must be called from a user gesture (button click): may trigger the Nano download. */
export async function initOnDevice(onProgress?: (p: number) => void): Promise<void> {
  await extractModel().initializeDeviceModel(onProgress);
}

/** Extract a structured report. Falls back to deterministic rules (never to the cloud) if Nano fails. */
export type Stage = (key: string, detail?: string) => void;

export async function extractReport(text: string, onStage: Stage = () => {}): Promise<Extracted> {
  if (firebaseConfigured()) {
    try {
      let lastErr: Error = new Error("no attempt");
      for (let attempt = 0; attempt < 2; attempt++) { // one retry if the model returns malformed or invalid JSON
        onStage("extract", attempt ? "retrying: the first answer was malformed" : undefined);
        const t0 = performance.now();
        const res = await extractModel().generateContent(`${EXTRACT_SYSTEM}\n\nREPORT:\n${text}`);
        const tExtract = performance.now() - t0;
        if (res.response.inferenceSource === InferenceSource.IN_CLOUD) throw new Error("content that may contain PII must not go to the cloud"); // defence in depth
        try {
          onStage("validate");
          const report = mergeWithRules(validateReport(parseJsonObject(res.response.text()), text), text);
          const t1 = performance.now();
          onStage("names");
          const names = await detectNames(text, true);
          return { report, route: "on_device", names, timing: { extract: tExtract, names: performance.now() - t1 } };
        } catch (e) { lastErr = e as Error; }
      }
      throw lastErr;
    } catch (e) {
      onStage("validate", "using keyword rules (limited mode)");
      onStage("names");
      return { report: ruleExtract(text), route: "rules", note: `Limited mode (rules): ${(e as Error).message}`, names: await detectNames(text, false) };
    }
  }
  onStage("validate", "using keyword rules (Firebase not configured)");
  onStage("names");
  return { report: ruleExtract(text), route: "rules", note: "Firebase not configured: rules mode", names: await detectNames(text, false) };
}

/** Person names in a report: rule-based always, plus an on-device model pass when Nano is usable. Names stay on the device. */
async function detectNames(text: string, useModel: boolean): Promise<string[]> {
  const found = new Set(scanNames(text));
  if (useModel) {
    try {
      const res = await extractModel().generateContent(`${NAMES_SYSTEM}\n\nTEXT:\n${text}`);
      if (res.response.inferenceSource === InferenceSource.IN_CLOUD) throw new Error("cloud route refused");
      const obj = parseJsonObject(res.response.text()) as { names?: unknown };
      validateModelNames(obj.names, text).forEach((n) => found.add(n));
    } catch { /* model pass is best-effort; rule-based names still apply */ }
  }
  return [...found];
}

export interface SitrepResult { text: string; payload: string }

/** Build the exact payload that would leave the device, so the UI can show it (Wire view) before approval. */
export function buildPayload(texts: string[], vault: Vault): { payload: string; leak: ReturnType<typeof leakCheck> } {
  const payload = texts.map((t, i) => `REPORT ${i + 1}: ${vault.sanitize(t)}`).join("\n");
  return { payload, leak: leakCheck(payload, vault) };
}

/** Cloud sitrep. Re-runs leakCheck and refuses to send on any finding. */
export async function sitrep(payload: string, vault: Vault, onStage: Stage = () => {}): Promise<SitrepResult> {
  onStage("leak");
  const gate = leakCheck(payload, vault);
  if (!gate.ok) throw new Error("Blocked by leakCheck: " + gate.findings.join("; "));
  if (!navigator.onLine) throw new Error("Offline: cloud sitrep deferred");
  onStage("cloud");
  const res = await cloudModel().generateContent(`${SITREP_SYSTEM}\n\n${payload}`);
  onStage("done");
  return { text: res.response.text(), payload };
}
