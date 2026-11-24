/** Split pasted text into separate field reports: one report per block separated by a blank line. */
export function splitReports(text: string): string[] {
  return text.split(/\r?\n\s*\r?\n/).map((s) => s.replace(/\s+/g, " ").trim()).filter((s) => s.length >= 3);
}
