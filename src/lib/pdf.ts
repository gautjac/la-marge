import * as pdfjs from "pdfjs-dist";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
// Vite resolves this to a hashed asset URL that works in the production build,
// not just dev. (pdfjs 6 ships an ESM worker.)
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfMeta {
  numPages: number;
  title?: string;
  author?: string;
}

export async function loadPdf(bytes: ArrayBuffer): Promise<PDFDocumentProxy> {
  // pdfjs transfers/detaches the buffer; pass a copy so the original (persisted
  // to IndexedDB) stays intact.
  const data = bytes.slice(0);
  const task = pdfjs.getDocument({ data });
  return task.promise;
}

/** Release a loaded document's worker resources (PDFDocumentProxy.destroy exists at runtime). */
export async function destroyPdf(doc: PDFDocumentProxy): Promise<void> {
  try {
    await (doc as unknown as { destroy: () => Promise<void> }).destroy();
  } catch {
    /* already gone */
  }
}

export async function readPdfMeta(doc: PDFDocumentProxy): Promise<PdfMeta> {
  let title: string | undefined;
  let author: string | undefined;
  try {
    const meta = await doc.getMetadata();
    const info = meta.info as { Title?: string; Author?: string } | undefined;
    if (info?.Title) title = info.Title.trim();
    if (info?.Author) author = info.Author.trim();
  } catch {
    /* metadata optional */
  }
  return { numPages: doc.numPages, title, author };
}

/** Extract plain text for a 1-based inclusive page range (for AI questions). */
export async function extractPdfText(
  doc: PDFDocumentProxy,
  fromPage: number,
  toPage: number,
): Promise<string> {
  const out: string[] = [];
  for (let p = fromPage; p <= toPage; p++) {
    try {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const strings = content.items
        .map((it) => ("str" in it ? it.str : ""))
        .filter(Boolean);
      out.push(strings.join(" "));
    } catch {
      /* skip unreadable page */
    }
  }
  return out.join("\n\n");
}

/** Render a page to a canvas at a target CSS width (device-pixel aware). */
export async function renderPdfPage(
  doc: PDFDocumentProxy,
  pageNum: number,
  canvas: HTMLCanvasElement,
  cssWidth: number,
): Promise<void> {
  const page: PDFPageProxy = await doc.getPage(pageNum);
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const base = page.getViewport({ scale: 1 });
  const scale = (cssWidth / base.width) * dpr;
  const viewport = page.getViewport({ scale });

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
  canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
}
