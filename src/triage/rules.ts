import type { FieldReport, Hazard } from "./schema";

const has = (t: string, words: string[]) => words.some((w) => t.includes(w));

/** Deterministic extractor (keywords are Malay and English): the offline fallback when Nano is unavailable, and the cross-check for Nano output. */
export function ruleExtract(text: string): FieldReport {
  const t = text.toLowerCase();
  let hazard: Hazard = "other";
  if (has(t, ["banjir", "air naik", "flood", "limpahan", "air bah", "tenggelam", "dimasuki air", "paras sungai", "paras lutut", "paras pinggang", "air sampai"])) hazard = "flood";
  else if (has(t, ["tanah runtuh", "tanah jerlus", "landslide", "mendapan", "mendap"])) hazard = "landslide";
  else if (has(t, ["gempa", "gegaran", "bumi bergegar", "earthquake", "tremor"])) hazard = "quake";

  const vulnerable: FieldReport["vulnerable"] = [];
  if (has(t, ["warga emas", "orang tua", "tua", "elderly", "nenek", "atuk"])) vulnerable.push("elderly");
  if (has(t, ["bayi", "baby", "infant", "budak kecil"])) vulnerable.push("infant");
  if (has(t, ["oku", "kerusi roda", "wheelchair", "lumpuh"])) vulnerable.push("oku");
  if (has(t, ["mengandung", "hamil", "pregnant"])) vulnerable.push("pregnant");

  const needs: FieldReport["needs"] = [];
  if (has(t, ["pindah", "evacuate", "evakuasi"])) needs.push("evacuate");
  if (has(t, ["sakit", "cedera", "luka", "ubat", "medical", "dialisis", "pengsan", "sesak nafas"])) needs.push("medical");
  if (has(t, ["makanan", "lapar", "food", "beras"])) needs.push("food");
  if (has(t, ["air minum", "air bersih", "clean water", "drinking water"])) needs.push("water");
  if (has(t, ["shelter", "tiada tempat", "rumah roboh", "tiada tempat tinggal"])) needs.push("shelter");
  if (has(t, ["terperangkap", "tersekat", "trapped", "rescue", "selamatkan", "bot", "tertimbus"])) needs.push("rescue");

  const m = t.match(/(\d{1,4})\s*(?:orang|mangsa|penduduk|keluarga|people|persons|jiwa)/);
  const people = m ? +m[1] : null;
  const loc = text.match(/(?:di|at|kampung|kg\.?|taman|jalan|jln\.?)\s+([A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*){0,3})/);
  const quote = (text.split(/[.!?\n]/).find((s) => s.trim().length > 3) ?? text).trim();

  const base: FieldReport = {
    hazard, location_text: loc ? loc[0].trim() : "", people_affected: people, vulnerable, needs,
    urgency: 2, evidence_quote: quote,
  };
  return { ...base, urgency: Math.max(base.urgency, floorUrgency(base, t)) as FieldReport["urgency"] };
}

/** Minimum urgency that rules guarantee. Model output can raise it but never lower it. */
export function floorUrgency(r: Pick<FieldReport, "needs" | "vulnerable" | "people_affected" | "hazard">, lowerText = ""): 1 | 2 | 3 | 4 | 5 {
  let f = 1;
  if (r.needs.includes("rescue")) f = Math.max(f, 4);
  if (r.needs.includes("medical")) f = Math.max(f, 3);
  if (r.needs.includes("evacuate")) f = Math.max(f, 3);
  if (r.vulnerable.length > 0 && (r.needs.includes("rescue") || r.needs.includes("medical"))) f = Math.max(f, 5);
  if (r.needs.includes("rescue") && r.vulnerable.includes("infant")) f = 5;
  if ((r.people_affected ?? 0) >= 20 && r.needs.length > 0) f = Math.max(f, 4);
  if (has(lowerText, ["air naik", "naik pantas", "rising"]) && r.needs.includes("rescue")) f = 5;
  return f as 1 | 2 | 3 | 4 | 5;
}

/** Merge model output with rules: urgency never below the rule floor; union of vulnerable/needs flags. */
export function mergeWithRules(model: FieldReport, source: string): FieldReport {
  const rules = ruleExtract(source);
  const needs = [...new Set([...model.needs, ...rules.needs])] as FieldReport["needs"];
  const vulnerable = [...new Set([...model.vulnerable, ...rules.vulnerable])] as FieldReport["vulnerable"];
  const merged = { ...model, needs, vulnerable };
  const floor = floorUrgency(merged, source.toLowerCase());
  return { ...merged, urgency: Math.max(model.urgency, floor) as FieldReport["urgency"] };
}
