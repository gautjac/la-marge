import { db, newId } from "../db";
import type { BookDoc, Section } from "../types";
import { parseEpub } from "./epub";
import { destroyPdf, extractPdfText, loadPdf, readPdfMeta } from "./pdf";

const PASTE_TARGET = 3800; // chars per section, on paragraph boundaries
const PDF_PAGES_PER_SECTION = 4;

/** Split pasted text into sections on paragraph boundaries near a target size. */
function splitPaste(text: string): Section[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  const paras = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const sections: Section[] = [];
  let buf: string[] = [];
  let bufLen = 0;

  const flush = () => {
    if (!buf.length) return;
    const body = buf.join("\n\n");
    sections.push({
      index: sections.length,
      label: "",
      text: body,
      chars: body.length,
    });
    buf = [];
    bufLen = 0;
  };

  for (const p of paras) {
    buf.push(p);
    bufLen += p.length + 2;
    if (bufLen >= PASTE_TARGET) flush();
  }
  flush();

  if (sections.length === 0 && clean) {
    sections.push({ index: 0, label: "", text: clean, chars: clean.length });
  }
  // Label sections (1-based) once total is known.
  const n = sections.length;
  sections.forEach((s, i) => {
    s.label = n === 1 ? "Texte" : `Partie ${i + 1}`;
  });
  return sections;
}

export async function ingestPaste(title: string, author: string, text: string): Promise<BookDoc> {
  const sections = splitPaste(text);
  const now = Date.now();
  const doc: BookDoc = {
    id: newId("doc"),
    kind: "paste",
    title: title.trim() || "Texte sans titre",
    author: author.trim() || undefined,
    sectionCount: sections.length,
    sections,
    createdAt: now,
    updatedAt: now,
    currentSection: 0,
    respondedSections: [],
  };
  await db.docs.put(doc);
  return doc;
}

export async function ingestEpub(file: File): Promise<BookDoc> {
  const bytes = await file.arrayBuffer();
  const parsed = await parseEpub(bytes);
  const now = Date.now();
  const sections: Section[] = parsed.sections.map((s, i) => ({
    index: i,
    label: s.label || `Chapitre ${i + 1}`,
    text: s.text,
    ref: s.href,
    chars: s.text.length,
  }));
  const doc: BookDoc = {
    id: newId("doc"),
    kind: "epub",
    title: parsed.title || file.name.replace(/\.epub$/i, ""),
    author: parsed.author,
    sectionCount: sections.length,
    sections,
    fileBytes: bytes,
    fileType: "application/epub+zip",
    createdAt: now,
    updatedAt: now,
    currentSection: 0,
    respondedSections: [],
  };
  await db.docs.put(doc);
  return doc;
}

export async function ingestPdf(file: File): Promise<BookDoc> {
  const bytes = await file.arrayBuffer();
  const pdf = await loadPdf(bytes);
  const meta = await readPdfMeta(pdf);
  const now = Date.now();

  const sections: Section[] = [];
  let i = 0;
  for (let start = 1; start <= meta.numPages; start += PDF_PAGES_PER_SECTION) {
    const end = Math.min(start + PDF_PAGES_PER_SECTION - 1, meta.numPages);
    const text = await extractPdfText(pdf, start, end);
    sections.push({
      index: i,
      label: start === end ? `p. ${start}` : `p. ${start}–${end}`,
      text,
      pages: [start, end],
      chars: text.length,
    });
    i++;
  }
  await destroyPdf(pdf);

  const doc: BookDoc = {
    id: newId("doc"),
    kind: "pdf",
    title: meta.title || file.name.replace(/\.pdf$/i, ""),
    author: meta.author,
    sectionCount: sections.length,
    sections,
    fileBytes: bytes,
    fileType: "application/pdf",
    createdAt: now,
    updatedAt: now,
    currentSection: 0,
    respondedSections: [],
  };
  await db.docs.put(doc);
  return doc;
}
