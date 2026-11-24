import type { FieldReport, Hazard } from "./schema";

const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whole-word / whole-phrase match (so "tua" does not match "bantuan", "bot" does not match "robot"). */
const has = (t: string, words: string[]) => words.some((w) => new RegExp(`(?<![a-z])${esc(w)}(?![a-z])`).test(t));
/** Phrases that cancel a need ("tiada kecederaan", "belum perlu pindah") are removed before matching. */
const NEG = /\b(?:tiada|tak ada|tidak ada|no)\s+(?:orang\s+)?(?:kecederaan|cedera|mangsa|injur\w*|casualt\w*|kerosakan)\b|\b(?:belum|tidak|tak)\s+perlu\s+(?:pindah|evakuasi)\b|\bnot\s+(?:injured|hurt)\b|\bno\s+need\s+to\s+(?:evacuate|move)\b|\bnot\s+(?:yet\s+)?(?:need|required)\s+to\s+evacuate\b|\bno\s+damage\b|\b(?:no\s+one|nobody|no\s+person)\s+(?:was\s+|is\s+)?(?:injured|hurt)\b|\bwithout\s+injur\w*\b/g;

/** Deterministic extractor (keywords are Malay and English): the offline fallback when Nano is unavailable, and the cross-check for Nano output. */
export function ruleExtract(text: string): FieldReport {
  const t = text.toLowerCase().replace(NEG, " ");
  let hazard: Hazard = "other";
  if (has(t, ["banjir", "air naik", "flood", "limpahan", "air bah", "tenggelam", "dimasuki air", "paras sungai", "paras lutut", "paras pinggang", "air sampai", "air masuk", "air sudah masuk", "air dah msk", "air dah masuk", "water rising", "water is rising", "rising fast", "flooded", "flooding", "floodwater", "flood water", "under water", "underwater", "submerged", "knee-deep", "waist-deep", "waist level", "knee level", "river level", "water level", "water has entered", "water entered", "water in the house", "water already", "receding"])) hazard = "flood";
  else if (has(t, ["tanah runtuh", "tanah jerlus", "landslide", "mendapan", "mendap", "ditimbus", "tertimbus", "cerun", "ground has collapsed", "ground has given way", "subsidence", "sinkhole", "starting to sink", "mudslide", "slope", "cracks in the slope", "buried"])) hazard = "landslide";
  else if (has(t, ["gempa", "gegaran", "bumi bergegar", "earthquake", "tremor", "quake", "aftershock", "shaking"])) hazard = "quake";

  const vulnerable: FieldReport["vulnerable"] = [];
  if (has(t, ["warga emas", "orang tua", "tua", "elderly", "nenek", "atuk", "grandma", "grandmother", "grandpa", "grandfather", "elderly woman", "elderly man", "old man", "old woman", "mak cik", "pak cik", "makcik", "pakcik", "senior citizen"])) vulnerable.push("elderly");
  if (has(t, ["bayi", "baby", "babies", "infants", "small child", "newborn", "budak kecil", "kanak-kanak kecil", "toddler"])) vulnerable.push("infant");
  if (has(t, ["oku", "kerusi roda", "wheelchair", "wheelchairs", "disabled", "disability", "paralysed", "paralyzed", "cant walk", "can't walk", "cannot walk", "unable to walk", "lumpuh", "tak boleh berjalan", "tidak boleh berjalan", "x boleh jln", "tak boleh jalan", "cannot walk"])) vulnerable.push("oku");
  if (has(t, ["mengandung", "hamil", "pregnant", "expecting"])) vulnerable.push("pregnant");

  const needs: FieldReport["needs"] = [];
  if (has(t, ["pindah", "dipindahkan", "evacuate", "evacuated", "evacuation", "evacuating", "move out", "must be moved", "to be moved", "evakuasi", "kosongkan", "dikosongkan", "berisiko", "at risk"])) needs.push("evacuate");
  if (has(t, ["sakit", "pesakit", "cedera", "berdarah", "luka", "ubat", "medical", "dialysis", "patient", "patients", "injury", "injured", "fainted", "short of breath", "heart condition", "heart disease", "heart attack", "medicine", "insulin", "oxygen machine", "doctor", "pregnant", "diabetic", "bleeding", "clinic",  "dialisis", "pengsan", "sesak nafas", "oksigen", "insulin", "klinik", "hospital", "ambulans", "ambulance", "mengandung", "bersalin"])) needs.push("medical");
  if (has(t, ["makanan", "lapar", "food", "beras", "hungry", "starving", "run out of food", "no food", "ran out of food", "run out of food"])) needs.push("food");
  if (has(t, ["air minum", "air bersih", "clean water", "drinking water", "no water", "safe water"])) needs.push("water");
  if (has(t, ["shelter", "nowhere to live", "nowhere to stay", "homeless", "no shelter", "tiada tempat", "rumah roboh", "tiada tempat tinggal"])) needs.push("shelter");
  if (has(t, ["terperangkap", "trapped", "stuck", "rescue", "selamatkan", "penyelamat", "bot", "boat", "tertimbus", "ditimbus", "tertindih", "tlg", "tolong", "please help", "urgent help", "send help", "help us", "help!", "bumbung", "rooftop", "roof", "search urgently", "pinned", "buried", "stuck", "cannot move", "can't move", "still inside", "cut off", "no way out", "hilang", "missing", "masih di dalam", "still inside", "tak boleh bergerak", "tidak boleh bergerak", "tak boleh berjalan", "x boleh jln", "cannot walk"])) needs.push("rescue");

  const m = t.match(/(\d{1,4})\s*(?:orang|org|mangsa|penduduk|pelajar|pesakit|keluarga|people|ppl|persons|residents|jiwa|families|family members|children|students|patients|staff|adults)/);
  const people = m ? +m[1] : null;
  const age = t.match(/(\d{1,3})\s*(?:tahun|thn|years?|yrs?|y\/o|year-old|years old)/);
  if (age) { const a = +age[1]; if (a >= 60 && !vulnerable.includes("elderly")) vulnerable.push("elderly"); if (a <= 4 && !vulnerable.includes("infant")) vulnerable.push("infant"); }
  const critical = has(t, ["sesak nafas", "sakit jantung", "oksigen", "pengsan", "tak sedar", "tidak sedar", "berdarah", "unconscious", "bleeding", "fainted", "short of breath", "heart attack", "not breathing", "chest pain", "oxygen machine", "battery is almost empty"]);
  const loc = text.match(PLACE) ?? text.match(PREP);
  const quote = (text.split(/[.!?\n]/).find((s) => s.trim().length > 3) ?? text).trim();

  const base: FieldReport = {
    hazard, location_text: loc ? loc[0].trim() : "", people_affected: people, vulnerable, needs,
    urgency: 2, evidence_quote: quote,
  };
  return { ...base, urgency: Math.max(base.urgency, floorUrgency(base, t, critical)) as FieldReport["urgency"] };
}

/** Minimum urgency that rules guarantee. Model output can raise it but never lower it. */
export function floorUrgency(r: Pick<FieldReport, "needs" | "vulnerable" | "people_affected" | "hazard">, lowerText = "", critical = false): 1 | 2 | 3 | 4 | 5 {
  let f = 1;
  if (critical) f = Math.max(f, 4);
  if (has(lowerText, ["segera", "cepat", "urgent", "urgently", "secepat", "asap", "immediately"]) && r.needs.includes("medical")) f = Math.max(f, 4);
  if (r.needs.includes("rescue")) f = Math.max(f, 4);
  if (r.needs.includes("medical")) f = Math.max(f, 3);
  if (r.needs.includes("evacuate")) f = Math.max(f, 3);
  if (r.vulnerable.length > 0 && (r.needs.includes("rescue") || r.needs.includes("medical"))) f = Math.max(f, 5);
  if (r.needs.includes("rescue") && r.vulnerable.includes("infant")) f = 5;
  if ((r.people_affected ?? 0) >= 20 && r.needs.length > 0) f = Math.max(f, 4);
  if (has(lowerText, ["gas leak", "gas pipe is leaking", "leaking gas", "paip gas bocor"])) f = Math.max(f, 4);
  if (has(lowerText, ["air naik", "naik pantas", "rising", "rising fast"]) && r.needs.includes("rescue")) f = 5;
  return f as 1 | 2 | 3 | 4 | 5;
}

const PLACE = /\b(?:[Kk]ampung|[Kk]g\.?|[Tt]aman|[Jj]alan|[Jj]ln\.?|[Ll]orong|[Bb]andar|[Pp]ekan|[Ss]ungai|[Ss]g\.?|[Bb]ukit|[Kk]uala)\s+[A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*){0,2}/;
const PREP = /\b(?:in|at|near|di)\s+([A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*){0,3})/;

/**
 * Merge model output with rules.
 * - Flags (needs, vulnerable) the rules confirm are shown normally; flags only the model proposed are kept but marked `unconfirmed`.
 * - If the model proposes more than three unconfirmed flags they are all discarded (counted in `discarded`).
 * - Urgency starts from the rule baseline; the model may raise it by at most one level (a small on-device model can over-flag), and it can never go below the rule floor.
 */
export function mergeWithRules(model: FieldReport, source: string): FieldReport {
  const rules = ruleExtract(source);
  const needs = [...new Set([...rules.needs, ...model.needs])] as FieldReport["needs"];
  const vulnerable = [...new Set([...rules.vulnerable, ...model.vulnerable])] as FieldReport["vulnerable"];
  const unconfirmed = [...model.needs.filter((n) => !rules.needs.includes(n)), ...model.vulnerable.filter((v) => !rules.vulnerable.includes(v))];
  const urgency = Math.max(rules.urgency, Math.min(model.urgency, rules.urgency + 1)) as FieldReport["urgency"];
  const base = { ...model, location_text: model.location_text || rules.location_text, urgency };
  // More than three model-only flags is not credible for one short report: keep only what the rules confirm.
  if (unconfirmed.length > 3) return { ...base, needs: rules.needs, vulnerable: rules.vulnerable, unconfirmed: [], discarded: unconfirmed.length };
  return { ...base, needs, vulnerable, unconfirmed };
}
