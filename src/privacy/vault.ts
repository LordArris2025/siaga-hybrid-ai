import { scan, type PiiType } from "./regexScanner";
import { scanNames } from "./nameScanner";

/** In-memory token vault. Never persisted: closing the tab destroys it. */
export class Vault {
  private byValue = new Map<string, string>();
  private byToken = new Map<string, string>();
  private counters = new Map<PiiType, number>();

  private norm(v: string, t: PiiType) {
    return t === "NAME" ? v.trim().toLowerCase() : v.replace(/[\s-]/g, "").toLowerCase();
  }

  private token(type: PiiType, value: string): string {
    const k = type + ":" + this.norm(value, type);
    const hit = this.byValue.get(k);
    if (hit) return hit;
    const n = (this.counters.get(type) ?? 0) + 1;
    this.counters.set(type, n);
    const tok = `[${type}_${n}]`;
    this.byValue.set(k, tok);
    this.byToken.set(tok, value);
    return tok;
  }

  /** Register a name known locally (e.g. from the shelter registry) so it is masked everywhere. */
  registerName(name: string) { if (name.trim().length >= 2) this.token("NAME", name); }

  /** Replace PII (regex-validated + registered names) with tokens. */
  sanitize(text: string): string {
    for (const n of scanNames(text)) this.registerName(n); // names introduced by a title or patronymic
    let out = text;
    const spans = scan(text).sort((a, b) => b.start - a.start);
    for (const s of spans) out = out.slice(0, s.start) + this.token(s.type, s.value) + out.slice(s.end);
    const names = [...this.byValue.keys()].filter((k) => k.startsWith("NAME:")).sort((a, b) => b.length - a.length);
    for (const k of names) {
      const tok = this.byValue.get(k)!;
      const original = this.byToken.get(tok)!;
      const re = new RegExp("\\b" + original.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "\\b", "gi");
      out = out.replace(re, tok);
    }
    return out;
  }

  /** Put originals back (local display only). */
  restore(text: string): string {
    return text.replace(/\[[A-Z]+_\d+\]/g, (t) => this.byToken.get(t) ?? t);
  }

  originals(): { type: PiiType; value: string }[] {
    return [...this.byToken.entries()].map(([tok, value]) => ({ type: tok.slice(1, tok.lastIndexOf("_")) as PiiType, value }));
  }
}
