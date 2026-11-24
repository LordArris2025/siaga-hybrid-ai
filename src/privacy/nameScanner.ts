// Rule-based person-name detection for free text (Malay/English honorific patterns).
// Catches names introduced by a title ("Encik Ali bin Abu", "Mrs Tan", "Dr Lim") or a Malay patronymic ("Ali bin Abu").
// Names with no title and no patronymic are NOT found here; the on-device model pass (client.ts) tries those.

const ci = (w: string) => w.split("").map((c) => (/[a-z]/i.test(c) ? `[${c.toLowerCase()}${c.toUpperCase()}]` : c.replace(/[.'’]/g, "\\$&"))).join("");
const TITLES = ["Encik", "En", "Puan", "Pn", "Cik", "Tuan", "Tn", "Datuk", "Dato", "Dato'", "Datin", "Dr", "Prof", "Haji", "Hajah", "Hj", "Hjh", "Pak", "Mak", "Makcik", "Pakcik", "Tok", "Mr", "Mrs", "Ms", "Miss", "Sir", "Madam", "Kak", "Abang", "Bang", "Ustaz", "Ustazah"];
const TITLE = `(?:${TITLES.map(ci).join("|")})\\.?`;
const PLACE = "(?:Kampung|Kg|Taman|Tmn|Jalan|Jln|Bandar|Pekan|Felda|Lorong|Sungai|Sg|Bukit|Pulau|Hospital|Klinik|Sekolah|Masjid|Dewan)\\b";
const PLACE_CI = `(?:${["Kampung", "Kg", "Taman", "Tmn", "Jalan", "Jln", "Bandar", "Pekan", "Felda", "Lorong", "Sungai", "Sg", "Bukit", "Pulau"].map(ci).join("|")})\\.?`;
const WORD = `(?!${PLACE})[A-Z][A-Za-z'’-]{1,}`;
const LINK = "(?:bin|binti|bt\\.?|b\\.|a\\/l|a\\/p|anak|al|bte)";
const NAME = `${WORD}(?:\\s+(?:${LINK}\\s+)?${WORD}){0,4}`;

// A title right after a place word is part of the place ("Kampung Tok Bali"), not a person.
const WITH_TITLE = new RegExp(`(?<!${PLACE_CI}\\s)\\b${TITLE}\\s+(${NAME})`, "g");
const PATRONYMIC = new RegExp(`(?<!${PLACE_CI}\\s)\\b(?!${TITLE}\\s)(${WORD}(?:\\s+${WORD}){0,2}\\s+${LINK}\\s+${WORD}(?:\\s+${WORD}){0,2})`, "g");

const INTRO = new RegExp(`\\b(?:${["Saya", "Nama saya", "Nama", "Name", "My name is", "I am", "Aku"].map(ci).join("|")})\\s*[:\\-]?\\s+(${WORD}(?:\\s+(?:${LINK}\\s+)?${WORD}){0,3})`, "g");

/** Returns distinct name strings (without the title) found in the text, longest first. */
export function scanNames(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(WITH_TITLE)) found.add(m[1].trim());
  for (const m of text.matchAll(INTRO)) found.add(m[1].trim());
  for (const m of text.matchAll(PATRONYMIC)) found.add(m[1].trim());
  return [...found].filter((n) => n.length >= 2).sort((a, b) => b.length - a.length);
}

/** Validate names proposed by a model: must occur verbatim in the text and look like a name. */
export function validateModelNames(names: unknown, text: string): string[] {
  if (!Array.isArray(names)) return [];
  const low = text.toLowerCase();
  const seen = new Set<string>(), out: string[] = [];
  for (const n of names.filter((x): x is string => typeof x === "string").map((x) => x.trim())) {
    const k = n.toLowerCase();
    if (n.length >= 2 && n.length <= 60 && low.includes(k) && !/\d/.test(n) && !seen.has(k)) { seen.add(k); out.push(n); }
  }
  return out;
}
