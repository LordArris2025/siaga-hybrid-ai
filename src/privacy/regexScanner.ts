import { luhn, validMyPhone, validNric } from "./validators";

export type PiiType = "NRIC" | "PHONE" | "EMAIL" | "CARD" | "NAME";
export interface Span { type: PiiType; start: number; end: number; value: string }

const PATTERNS: { type: PiiType; re: RegExp; ok: (v: string) => boolean }[] = [
  { type: "NRIC", re: /\b\d{6}[- ]?\d{2}[- ]?\d{4}\b/g, ok: validNric },
  { type: "CARD", re: /\b(?:\d[ -]?){13,19}\b/g, ok: luhn },
  { type: "PHONE", re: /(?:\+?60|\b0)[ -]?\d{1,2}[ -]?\d{3,4}[ -]?\d{4}\b/g, ok: validMyPhone },
  { type: "EMAIL", re: /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, ok: () => true },
];

/** Find PII spans. Overlaps resolved by priority order (NRIC before CARD before PHONE). */
export function scan(text: string): Span[] {
  const out: Span[] = [];
  const taken = (s: number, e: number) => out.some((o) => s < o.end && e > o.start);
  for (const p of PATTERNS) {
    for (const m of text.matchAll(p.re)) {
      const start = m.index ?? 0, end = start + m[0].length;
      if (p.ok(m[0]) && !taken(start, end)) out.push({ type: p.type, start, end, value: m[0] });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}
