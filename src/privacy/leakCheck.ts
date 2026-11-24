import { scan } from "./regexScanner";
import type { Vault } from "./vault";

export interface LeakResult { ok: boolean; findings: string[] }

const digits = (s: string) => s.replace(/\D/g, "");

/**
 * Last gate before any cloud call. Blocks if the payload still contains
 * (a) an original value known to the vault, or (b) anything the scanner flags as PII.
 */
export function leakCheck(payload: string, vault: Vault): LeakResult {
  const findings: string[] = [];
  const lower = payload.toLowerCase();
  const pd = digits(payload);
  for (const { type, value } of vault.originals()) {
    if (type === "NAME") {
      if (lower.includes(value.trim().toLowerCase())) findings.push("original name still present");
    } else if (type === "EMAIL" || type === "ADDRESS") {
      if (lower.includes(value.toLowerCase())) findings.push(`original ${type} still present`);
    } else {
      const vd = digits(value);
      if (vd.length >= 8 && pd.includes(vd)) findings.push(`original ${type} still present`);
    }
  }
  for (const s of scan(payload)) findings.push(`${s.type} detected by scanner`);
  return { ok: findings.length === 0, findings };
}
