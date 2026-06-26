import type { BookDoc, Highlight, Lang, Marginalia } from "../types";

function fmtDate(ts: number, lang: Lang): string {
  try {
    return new Date(ts).toLocaleDateString(lang === "en" ? "en-CA" : "fr-CA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

export function buildMarkdown(
  docs: BookDoc[],
  marginalia: Marginalia[],
  highlights: Highlight[],
  lang: Lang,
): string {
  const en = lang === "en";
  const lines: string[] = [];
  lines.push(`# ${en ? "Carnet — La Marge" : "Carnet — La Marge"}`);
  lines.push("");
  lines.push(`*${en ? "Exported" : "Exporté"} ${fmtDate(Date.now(), lang)}*`);
  lines.push("");

  const byDoc = new Map<string, BookDoc>();
  docs.forEach((d) => byDoc.set(d.id, d));

  const docIds = [...new Set([...marginalia.map((m) => m.docId), ...highlights.map((h) => h.docId)])];

  for (const docId of docIds) {
    const doc = byDoc.get(docId);
    const ms = marginalia
      .filter((m) => m.docId === docId)
      .sort((a, b) => a.sectionIndex - b.sectionIndex || a.createdAt - b.createdAt);
    const hs = highlights
      .filter((h) => h.docId === docId)
      .sort((a, b) => a.sectionIndex - b.sectionIndex || a.createdAt - b.createdAt);
    if (!ms.length && !hs.length) continue;

    lines.push(`## ${doc?.title ?? (en ? "Unknown book" : "Livre inconnu")}`);
    if (doc?.author) lines.push(`*${doc.author}*`);
    lines.push("");

    if (ms.length) {
      lines.push(`### ${en ? "Answers" : "Réponses"}`);
      lines.push("");
      for (const m of ms) {
        lines.push(`> **${m.sectionLabel}** — ${fmtDate(m.createdAt, lang)}`);
        lines.push(`>`);
        lines.push(`> *${en ? "Question" : "Question"}:* ${m.question}`);
        lines.push("");
        lines.push(m.answer || "—");
        lines.push("");
        if (m.relance) {
          lines.push(`*${en ? "The margin replied" : "La marge a répondu"}:* ${m.relance}`);
          lines.push("");
        }
        lines.push("---");
        lines.push("");
      }
    }

    if (hs.length) {
      lines.push(`### ${en ? "Highlights" : "Surlignements"}`);
      lines.push("");
      for (const h of hs) {
        lines.push(`- **${h.sectionLabel}:** “${h.text}”${h.note ? `  \n  — ${h.note}` : ""}`);
      }
      lines.push("");
    }
  }

  if (docIds.length === 0) {
    lines.push(en ? "_No marginalia yet._" : "_Pas encore de marginalia._");
  }
  return lines.join("\n");
}

export function downloadText(filename: string, content: string, mime = "text/markdown") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
