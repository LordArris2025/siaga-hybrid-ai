// Document import: turns a PDF, Word (.docx) or text file into plain text, entirely in the browser.
// Nothing is uploaded; the libraries are bundled with the app and loaded only when needed (works offline).
// Paragraphs are separated by a blank line so splitReports() can treat each one as a separate field report.

export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_PDF_PAGES = 40;
export const MAX_CHARS = 30000;
export const ACCEPT = ".txt,.md,.csv,.pdf,.docx";

import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export class ImportError extends Error {}

const ext = (name: string) => (name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "");

/** Normalise extracted text: unify newlines, trim line ends, collapse 3+ newlines to one blank line. */
export function tidy(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

async function fromDocx(buf: ArrayBuffer): Promise<string> {
  const mod = await import("mammoth/mammoth.browser.js");
  const mammoth = mod.default ?? (mod as unknown as typeof mod.default);
  const r = await mammoth.extractRawText({ arrayBuffer: buf });
  return r.value; // mammoth already separates paragraphs with a blank line
}

interface TextItem { str: string; transform: number[]; hasEOL?: boolean; height?: number }

type Pdfjs = typeof import("pdfjs-dist");
let pdfWorker: Worker | null = null;
/** One shared, already-running worker: later imports (even offline) never need to fetch the worker file again. */
async function loadPdfjs(): Promise<Pdfjs> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfWorker) pdfWorker = new Worker(workerUrl, { type: "module" });
  pdfjs.GlobalWorkerOptions.workerPort = pdfWorker;
  return pdfjs;
}

async function fromPdf(buf: ArrayBuffer): Promise<string> {
  const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
  const doc = await task.promise;
  if (doc.numPages > MAX_PDF_PAGES) throw new ImportError(`PDF has ${doc.numPages} pages; the limit is ${MAX_PDF_PAGES}.`);
  const out: string[] = [];
  try {
  for (let p = 1; p <= doc.numPages; p++) {
    const content = await (await doc.getPage(p)).getTextContent();
    let line = "", lastY: number | null = null, lastH = 10;
    const lines: { text: string; gap: number }[] = [];
    for (const it of content.items as TextItem[]) {
      if (typeof it.str !== "string") continue;
      const y = it.transform?.[5] ?? 0, h = it.height || lastH || 10;
      if (lastY !== null && Math.abs(y - lastY) > h * 0.6) { lines.push({ text: line, gap: Math.abs(y - lastY) / h }); line = ""; }
      line += it.str;
      lastY = y; lastH = h;
    }
    if (line.trim()) lines.push({ text: line, gap: 0 });
    // A vertical gap of more than ~1.8 line heights starts a new paragraph (new report).
    let para = "";
    for (let i = 0; i < lines.length; i++) {
      para += (para ? " " : "") + lines[i].text.trim();
      if (lines[i].gap > 1.8 || i === lines.length - 1) { out.push(para); para = ""; }
    }
  }
  } finally { void task.destroy(); }
  return out.filter((s) => s.trim()).join("\n\n");
}

/** Read a user-chosen file and return plain text ready for the report box. Throws ImportError with a readable message. */
export async function extractText(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new ImportError(`File is larger than ${MAX_FILE_BYTES / 1048576} MB.`);
  const e = ext(file.name);
  let text: string;
  try {
    if (e === "pdf") text = await fromPdf(await file.arrayBuffer());
    else if (e === "docx") text = await fromDocx(await file.arrayBuffer());
    else if (["txt", "md", "csv", ""].includes(e)) text = await file.text();
    else throw new ImportError(`Unsupported file type ".${e}". Use .pdf, .docx, .txt, .md or .csv, or paste the text.`);
  } catch (err) {
    if (err instanceof ImportError) throw err;
    throw new ImportError(`Could not read ${file.name} (${(err as Error).message || "unknown error"}). Try pasting the text instead.`);
  }
  text = tidy(text);
  if (!text) throw new ImportError(e === "pdf" ? "No selectable text found. A scanned (image-only) PDF cannot be read; paste the text instead." : "The file contains no text.");
  if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS) + "\n\n[truncated]";
  return text;
}

/** Pre-load the PDF/Word readers while online so that importing still works after the network drops. */
export function warmUp(): Promise<void> {
  return Promise.all([import("mammoth/mammoth.browser.js"), loadPdfjs()]).then(() => undefined, () => undefined);
}
