// Deterministic validators. Pure functions, no I/O. Used by regexScanner and unit tests.

/** Malaysian NRIC: YYMMDD-PB-###G. Checks a real calendar date and a plausible place-of-birth code. */
export function validNric(raw: string): boolean {
  const d = raw.replace(/\D/g, "");
  if (d.length !== 12) return false;
  const yy = +d.slice(0, 2), mm = +d.slice(2, 4), dd = +d.slice(4, 6), pb = +d.slice(6, 8);
  if (mm < 1 || mm > 12 || dd < 1) return false;
  // Year is ambiguous (19yy or 20yy); accept if valid in either century.
  const ok = [1900, 2000].some((c) => {
    const dt = new Date(Date.UTC(c + yy, mm - 1, dd));
    return dt.getUTCMonth() === mm - 1 && dt.getUTCDate() === dd;
  });
  if (!ok) return false;
  return pb >= 1 && pb <= 99 && !(pb >= 17 && pb <= 20);
}

/** Luhn check for payment card numbers (13-19 digits). */
export function luhn(raw: string): boolean {
  const d = raw.replace(/\D/g, "");
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0, alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = +d[i];
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return sum % 10 === 0;
}

/** Malaysian phone: mobile 01x, landline 0[3-9], optional +60/60 prefix. */
export function validMyPhone(raw: string): boolean {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("60")) d = "0" + d.slice(2);
  if (/^01\d{8,9}$/.test(d)) return true;
  return /^0[3-9]\d{7,8}$/.test(d);
}
