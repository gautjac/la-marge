import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, newId } from "../db";
import { applyHighlights, getSelectionWithin } from "../lib/highlight";
import { destroyPdf, loadPdf, renderPdfPage } from "../lib/pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { T } from "../i18n";
import type { BookDoc, Highlight, Lang, Marginalia, Section, Settings } from "../types";
import { QuestionGate } from "./QuestionGate";
import { Button, MarginMark } from "./ui";

interface Props {
  lang: Lang;
  t: T;
  doc: BookDoc;
  settings: Settings;
  onBack: () => void;
}

const FONT_CLASS: Record<Settings["readFont"], string> = {
  read: "font-read",
  body: "font-body",
  display: "font-display",
};

/** Convert plain paste text (paragraphs) into safe HTML. */
function plainToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>")}</p>`)
    .join("");
}

export function Reader({ lang, t, doc: initialDoc, settings, onBack }: Props) {
  const doc = useLiveQuery(() => db.docs.get(initialDoc.id), [initialDoc.id], initialDoc) ?? initialDoc;
  const [sectionIdx, setSectionIdx] = useState(initialDoc.currentSection || 0);
  const section: Section = doc.sections[Math.min(sectionIdx, doc.sections.length - 1)];

  const highlights = useLiveQuery(
    () => db.highlights.where("docId").equals(doc.id).toArray(),
    [doc.id],
    [] as Highlight[],
  );
  const sectionMarginalia = useLiveQuery(
    async () => {
      const all = await db.marginalia.where("docId").equals(doc.id).toArray();
      return all;
    },
    [doc.id],
    [] as Marginalia[],
  );

  const [gateOpen, setGateOpen] = useState(false);
  const [reviewMargin, setReviewMargin] = useState<Marginalia | null>(null);
  const proseRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // selection popover
  const [sel, setSel] = useState<{ text: string; x: number; y: number } | null>(null);
  const [noteMode, setNoteMode] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  // ── PDF rendering ────────────────────────────────────────────────────────
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const pdfContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let local: PDFDocumentProxy | null = null;
    if (doc.kind === "pdf" && doc.fileBytes) {
      loadPdf(doc.fileBytes)
        .then((p) => {
          if (cancelled) {
            void destroyPdf(p);
            return;
          }
          local = p;
          setPdfDoc(p);
        })
        .catch(() => setPdfDoc(null));
    }
    return () => {
      cancelled = true;
      if (local) void destroyPdf(local);
      setPdfDoc(null);
    };
  }, [doc.kind, doc.fileBytes]);

  // render pdf pages for current section
  useEffect(() => {
    if (doc.kind !== "pdf" || !pdfDoc || !section.pages || !pdfContainerRef.current) return;
    const container = pdfContainerRef.current;
    container.innerHTML = "";
    const [start, end] = section.pages;
    const width = Math.min(container.clientWidth || 700, 820);
    let cancelled = false;
    (async () => {
      for (let p = start; p <= end; p++) {
        if (cancelled) return;
        const canvas = document.createElement("canvas");
        canvas.className = "mx-auto mb-6 rounded-md shadow-page bg-white";
        container.appendChild(canvas);
        try {
          await renderPdfPage(pdfDoc, p, canvas, width);
        } catch {
          canvas.remove();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc.kind, pdfDoc, section.pages, sectionIdx]);

  // ── HTML content for paste/epub ──────────────────────────────────────────
  const html = useMemo(() => {
    if (doc.kind === "pdf") return "";
    if (doc.kind === "epub") {
      // epub sections stored as text in our model; we re-paragraph for clean reading
      // (we kept text, not html, to keep DB light and rendering safe).
      return plainToHtml(section.text);
    }
    return plainToHtml(section.text);
  }, [doc.kind, section.text]);

  // apply highlights after render
  useEffect(() => {
    if (!proseRef.current || doc.kind === "pdf") return;
    const node = proseRef.current;
    node.innerHTML = html;
    const here = (highlights ?? []).filter((h) => h.sectionIndex === section.index);
    applyHighlights(node, here.map((h) => ({ text: h.text, color: h.color, id: h.id })));
  }, [html, highlights, section.index, doc.kind]);

  // selection → popover
  const onMouseUp = useCallback(() => {
    const root = doc.kind === "pdf" ? null : proseRef.current;
    if (!root) {
      setSel(null);
      return;
    }
    const { text, rect } = getSelectionWithin(root);
    if (text && rect) {
      const scroller = scrollRef.current;
      const sr = scroller?.getBoundingClientRect();
      setSel({
        text,
        x: rect.left + rect.width / 2 - (sr?.left ?? 0),
        y: rect.top - (sr?.top ?? 0),
      });
    } else {
      setSel(null);
    }
  }, [doc.kind]);

  const addHighlight = async (color: "marker" | "rouge", withNote = false) => {
    if (!sel) return;
    const id = newId("h");
    const hl: Highlight = {
      id,
      docId: doc.id,
      sectionIndex: section.index,
      sectionLabel: section.label,
      text: sel.text,
      color,
      createdAt: Date.now(),
    };
    await db.highlights.put(hl);
    window.getSelection()?.removeAllRanges();
    setSel(null);
    if (withNote) {
      setNoteMode(id);
      setNoteText("");
    }
  };

  const saveNote = async () => {
    if (!noteMode) return;
    await db.highlights.update(noteMode, { note: noteText.trim() || undefined });
    setNoteMode(null);
    setNoteText("");
  };

  // navigation
  const persistCurrent = async (idx: number) => {
    await db.docs.update(doc.id, { currentSection: idx, updatedAt: Date.now() });
  };

  const goPrev = async () => {
    if (sectionIdx <= 0) return;
    const idx = sectionIdx - 1;
    setSectionIdx(idx);
    await persistCurrent(idx);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const advance = async () => {
    const idx = Math.min(sectionIdx + 1, doc.sections.length - 1);
    setSectionIdx(idx);
    await persistCurrent(idx);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const responded = doc.respondedSections.includes(section.index);
  const isLast = sectionIdx >= doc.sections.length - 1;

  const existingForSection = useMemo(
    () => (sectionMarginalia ?? []).find((m) => m.sectionIndex === section.index),
    [sectionMarginalia, section.index],
  );

  const handleNext = () => {
    if (responded) {
      if (!isLast) advance();
      return;
    }
    setGateOpen(true);
  };

  const progress = doc.sectionCount
    ? Math.round(((sectionIdx + (responded ? 1 : 0)) / doc.sectionCount) * 100)
    : 0;

  const readingStyle = {
    fontSize: `${settings.fontSize}px`,
    lineHeight: settings.lineHeight,
  } as const;

  return (
    <div className="relative z-10 flex flex-col h-[100dvh]">
      {/* top bar */}
      <header className="shrink-0 border-b border-[var(--edge)] bg-[var(--bg-warm)]/80 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-14 flex items-center gap-3">
          <button
            onClick={onBack}
            className="font-sans text-sm text-[var(--text-soft)] hover:text-[var(--text)] flex items-center gap-1.5"
          >
            <span aria-hidden>←</span> {t("library")}
          </button>
          <div className="flex-1 min-w-0 text-center px-2">
            <p className="font-display truncate" style={{ color: "var(--text)" }}>
              {doc.title}
            </p>
          </div>
          <div className="font-sans text-xs text-[var(--text-faint)] tabular-nums whitespace-nowrap">
            {progress}%
          </div>
        </div>
        <div className="h-0.5 bg-[var(--edge)]">
          <div className="h-full transition-all" style={{ width: `${progress}%`, background: "var(--accent)" }} />
        </div>
      </header>

      {/* reading surface */}
      <div ref={scrollRef} className="relative flex-1 overflow-y-auto" onMouseUp={onMouseUp} onTouchEnd={onMouseUp}>
        <div className="mx-auto max-w-2xl px-5 sm:px-8 py-10 sm:py-14">
          <div className="flex items-center gap-3 mb-7">
            <MarginMark className="h-6 w-4" />
            <span className="font-sans text-xs uppercase tracking-[0.18em] text-[var(--text-faint)]">
              {section.label}
            </span>
            {responded && (
              <span className="font-hand text-base text-[var(--accent)]">· {t("answered")}</span>
            )}
          </div>

          {doc.kind === "pdf" ? (
            <div ref={pdfContainerRef} className="pdf-pages min-h-[40vh]" />
          ) : (
            <div
              ref={proseRef}
              className={`prose-read ${FONT_CLASS[settings.readFont]} max-w-none`}
              style={readingStyle}
            />
          )}

          {/* section nav */}
          <div className="mt-12 flex items-center justify-between gap-3 border-t border-[var(--edge)] pt-6">
            <Button variant="ghost" onClick={goPrev} disabled={sectionIdx <= 0}>
              ← {t("prev")}
            </Button>

            {!responded ? (
              <Button variant="primary" onClick={handleNext}>
                ✎ {t("finishSection")}
              </Button>
            ) : isLast ? (
              <Button variant="soft" onClick={() => setGateOpen(true)}>
                {existingForSection ? t("editAnswer") : t("askQuestion")}
              </Button>
            ) : (
              <Button variant="primary" onClick={advance}>
                {t("next")} →
              </Button>
            )}
          </div>

          {/* this section's saved answer, inline in the margin */}
          {existingForSection && (
            <button
              onClick={() => setReviewMargin(existingForSection)}
              className="mt-6 block w-full text-left rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-4 py-3 hover:border-[var(--text-faint)] transition-colors"
            >
              <p className="font-sans text-[0.68rem] uppercase tracking-wide text-[var(--accent)] mb-1">
                {t("answered")}
              </p>
              <p className="font-display text-sm text-[var(--text)] line-clamp-1 mb-1">
                {existingForSection.question}
              </p>
              <p className="font-body italic text-[var(--text-soft)] text-sm line-clamp-2">
                {existingForSection.answer}
              </p>
            </button>
          )}
        </div>

        {/* selection popover */}
        {sel && (
          <div
            className="absolute z-30 -translate-x-1/2 -translate-y-full animate-fadeIn"
            style={{ left: sel.x, top: sel.y - 8 }}
          >
            <div className="flex items-center gap-1 rounded-full border border-[var(--edge)] bg-[var(--bg-warm)] px-1.5 py-1 shadow-lift">
              <button
                className="rounded-full px-2.5 py-1 text-sm hover:bg-[var(--surface)] flex items-center gap-1.5"
                onClick={() => addHighlight("marker")}
                title={t("highlight")}
              >
                <span className="inline-block h-3 w-3 rounded-sm" style={{ background: "var(--marker)" }} />
                {t("highlight")}
              </button>
              <span className="h-4 w-px bg-[var(--edge)]" />
              <button
                className="rounded-full px-2.5 py-1 text-sm hover:bg-[var(--surface)] flex items-center gap-1.5"
                onClick={() => addHighlight("rouge", true)}
                title={t("withNote")}
              >
                <span className="inline-block h-3 w-3 rounded-sm border-b-2" style={{ borderColor: "var(--accent)" }} />
                {t("withNote")}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* note composer */}
      {noteMode && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" onClick={() => setNoteMode(null)}>
          <div className="absolute inset-0 bg-black/30" />
          <div
            className="relative w-full max-w-md rounded-2xl border border-[var(--edge)] bg-[var(--panel)] p-5 shadow-lift animate-riseIn"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-sans text-xs uppercase tracking-wide text-[var(--text-faint)] mb-2">
              {t("addNote")}
            </p>
            <textarea
              className="field w-full px-3 py-2 font-body min-h-[90px] resize-y"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder={t("noteOnHighlight")}
              autoFocus
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setNoteMode(null)}>
                {t("cancel")}
              </Button>
              <Button variant="primary" onClick={saveNote}>
                {t("save")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* the gate */}
      {gateOpen && (
        <QuestionGate
          lang={lang}
          t={t}
          doc={doc}
          section={section}
          gateRequired={settings.gateRequired}
          existing={existingForSection}
          onClose={() => {
            setGateOpen(false);
            if (!isLast && doc.respondedSections.includes(section.index)) advance();
          }}
          onAnswered={() => {
            /* db updates via live query */
          }}
          onSkip={() => {
            setGateOpen(false);
            if (!isLast) advance();
          }}
        />
      )}

      {/* review a saved answer */}
      {reviewMargin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setReviewMargin(null)}>
          <div className="absolute inset-0 bg-black/35" />
          <div
            className="relative w-full max-w-lg rounded-2xl border border-[var(--edge)] bg-[var(--panel)] p-6 shadow-lift animate-riseIn"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-sans text-xs uppercase tracking-wide text-[var(--text-faint)] mb-2">
              {reviewMargin.sectionLabel}
            </p>
            <h3 className="font-display text-xl mb-3" style={{ color: "var(--text)" }}>
              {reviewMargin.question}
            </h3>
            <p className="font-body text-[1.02rem] leading-relaxed text-[var(--text)] whitespace-pre-wrap">
              {reviewMargin.answer}
            </p>
            {reviewMargin.relance && (
              <div className="mt-4 rounded-xl border-l-2 border-[var(--accent)] bg-[var(--surface)] px-4 py-3">
                <p className="font-sans text-[0.7rem] uppercase tracking-wide text-[var(--accent)] mb-1">
                  {t("relanceLabel")}
                </p>
                <p className="font-body italic text-[var(--text-soft)]">{reviewMargin.relance}</p>
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="soft"
                onClick={() => {
                  setReviewMargin(null);
                  setGateOpen(true);
                }}
              >
                {t("editAnswer")}
              </Button>
              <Button variant="primary" onClick={() => setReviewMargin(null)}>
                {t("close")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
