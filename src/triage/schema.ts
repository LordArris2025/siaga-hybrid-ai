export type Hazard = "flood" | "landslide" | "quake" | "other";
export const NEEDS = ["evacuate", "medical", "food", "water", "shelter", "rescue"] as const;
export const VULN = ["elderly", "infant", "oku", "pregnant"] as const;

export interface FieldReport {
  hazard: Hazard;
  location_text: string;
  people_affected: number | null;
  vulnerable: (typeof VULN)[number][];
  needs: (typeof NEEDS)[number][];
  urgency: 1 | 2 | 3 | 4 | 5;
  evidence_quote: string;
  /** Flags proposed only by the on-device model that the rules could not confirm in the text. Shown as unconfirmed; they never raise urgency by more than one level. */
  unconfirmed?: string[];
  /** Number of model-only flags thrown away because there were too many to be credible (small models sometimes tick every box). */
  discarded?: number;
}

/** Extract the first JSON object from model text (on-device models may wrap JSON in prose or fences). */
export function parseJsonObject(text: string): unknown {
  const t = text.replace(/```(?:json)?/gi, "");
  const s = t.indexOf("{");
  if (s < 0) throw new Error("no JSON found");
  const parse = (x: string) => { try { return JSON.parse(x); } catch { return JSON.parse(x.replace(/,\s*([}\]])/g, "$1")); } }; // small on-device models often leave trailing commas
  let depth = 0;
  for (let i = s; i < t.length; i++) {
    if (t[i] === "{") depth++;
    else if (t[i] === "}" && --depth === 0) return parse(t.slice(s, i + 1));
  }
  throw new Error("incomplete JSON");
}

/** Validate untrusted model output. evidence_quote must exist verbatim in the source text. */
export function validateReport(obj: unknown, source: string): FieldReport {
  const o = obj as Record<string, unknown>;
  const hz = ["flood", "landslide", "quake", "other"];
  const hazard = hz.includes(o.hazard as string) ? (o.hazard as Hazard) : "other";
  const pa = typeof o.people_affected === "number" && o.people_affected >= 0 && o.people_affected < 100000 ? Math.floor(o.people_affected) : null;
  const vulnerable = (Array.isArray(o.vulnerable) ? o.vulnerable : []).filter((v): v is FieldReport["vulnerable"][number] => (VULN as readonly string[]).includes(v));
  const needs = (Array.isArray(o.needs) ? o.needs : []).filter((v): v is FieldReport["needs"][number] => (NEEDS as readonly string[]).includes(v));
  const u = Math.round(Number(o.urgency));
  const urgency = (u >= 1 && u <= 5 ? u : 3) as FieldReport["urgency"];
  const quote = typeof o.evidence_quote === "string" ? o.evidence_quote.trim() : "";
  if (!quote || !source.toLowerCase().includes(quote.toLowerCase())) throw new Error("evidence_quote not found verbatim in source text");
  return { hazard, location_text: String(o.location_text ?? "").slice(0, 200), people_affected: pa, vulnerable, needs, urgency, evidence_quote: quote };
}
