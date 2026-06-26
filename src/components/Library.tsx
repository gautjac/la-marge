import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { ingestEpub, ingestPaste, ingestPdf } from "../lib/ingest";
import type { T } from "../i18n";
import type { BookDoc, Lang } from "../types";
import { Button, MarginMark, Modal, Pill, Spinner } from "./ui";

interface Props {
  lang: Lang;
  t: T;
  onOpen: (docId: string) => void;
}

const kindLabel = (k: BookDoc["kind"], lang: Lang) =>
  k === "epub" ? "EPUB" : k === "pdf" ? "PDF" : lang === "en" ? "TEXT" : "TEXTE";

export function Library({ lang, t, onOpen }: Props) {
  const docs = useLiveQuery(() => db.docs.orderBy("updatedAt").reverse().toArray(), [], []);
  const counts = useLiveQuery(async () => {
    const all = await db.marginalia.toArray();
    const map: Record<string, number> = {};
    all.forEach((m) => (map[m.docId] = (map[m.docId] ?? 0) + 1));
    return map;
  }, [], {} as Record<string, number>);

  const [pasteOpen, setPasteOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const epubInput = useRef<HTMLInputElement>(null);
  const pdfInput = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined, kind: "epub" | "pdf") => {
    if (!file) return;
    setError(null);
    setBusy(t("parsing"));
    try {
      const doc = kind === "epub" ? await ingestEpub(file) : await ingestPdf(file);
      setBusy(null);
      onOpen(doc.id);
    } catch (e) {
      setBusy(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const remove = async (doc: BookDoc) => {
    if (!confirm(t("confirmDelete"))) return;
    await db.transaction("rw", db.docs, db.marginalia, db.highlights, async () => {
      await db.docs.delete(doc.id);
      await db.marginalia.where("docId").equals(doc.id).delete();
      await db.highlights.where("docId").equals(doc.id).delete();
    });
  };

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-8 py-10 animate-fadeIn">
      <header className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl" style={{ color: "var(--text)" }}>
            {t("yourShelf")}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => setPasteOpen(true)}>
            ✎ {t("pasteText")}
          </Button>
          <Button variant="soft" onClick={() => epubInput.current?.click()}>
            ◇ {t("uploadEpub")}
          </Button>
          <Button variant="soft" onClick={() => pdfInput.current?.click()}>
            ▤ {t("uploadPdf")}
          </Button>
        </div>
        <input
          ref={epubInput}
          type="file"
          accept=".epub,application/epub+zip"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0], "epub");
            e.target.value = "";
          }}
        />
        <input
          ref={pdfInput}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0], "pdf");
            e.target.value = "";
          }}
        />
      </header>

      {busy && (
        <div className="mb-6 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-4 py-3">
          <Spinner label={busy} />
        </div>
      )}
      {error && (
        <div className="mb-6 rounded-xl border border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] px-4 py-3 text-sm text-[var(--accent)] font-sans">
          {error}
        </div>
      )}

      {docs.length === 0 && !busy ? (
        <div className="rounded-2xl border border-dashed border-[var(--edge)] bg-[var(--surface)]/40 px-6 py-16 text-center">
          <div className="flex justify-center mb-4">
            <MarginMark className="h-10 w-6 opacity-70" />
          </div>
          <p className="font-body text-lg text-[var(--text-soft)] max-w-sm mx-auto">
            {t("emptyShelf")}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {docs.map((doc) => {
            const responded = doc.respondedSections.length;
            const total = doc.sectionCount;
            const progress = total ? Math.round((responded / total) * 100) : 0;
            const started = doc.currentSection > 0 || responded > 0;
            return (
              <li
                key={doc.id}
                className="group relative rounded-2xl border border-[var(--edge)] bg-[var(--bg-warm)] p-5 shadow-page transition-all hover:shadow-lift hover:-translate-y-0.5"
              >
                <button
                  className="block w-full text-left"
                  onClick={() => onOpen(doc.id)}
                  aria-label={`${t("open")} ${doc.title}`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Pill>{kindLabel(doc.kind, lang)}</Pill>
                    {counts[doc.id] ? (
                      <span className="font-hand text-lg text-[var(--accent)] leading-none">
                        {counts[doc.id]} {lang === "en" ? "in margin" : "en marge"}
                      </span>
                    ) : null}
                  </div>
                  <h3
                    className="font-display text-xl leading-snug mb-1 line-clamp-2"
                    style={{ color: "var(--text)" }}
                  >
                    {doc.title}
                  </h3>
                  {doc.author && (
                    <p className="font-body italic text-[var(--text-soft)] mb-3">{doc.author}</p>
                  )}

                  <div className="mt-3">
                    <div className="h-1.5 rounded-full bg-[var(--edge)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${progress}%`, background: "var(--accent)" }}
                      />
                    </div>
                    <p className="mt-1.5 font-sans text-xs text-[var(--text-faint)]">
                      {responded} {t("of")} {total} {t("sectionsResponded")}
                    </p>
                  </div>
                </button>

                <div className="mt-4 flex items-center justify-between">
                  <Button variant="primary" onClick={() => onOpen(doc.id)} className="!px-3 !py-1.5 text-sm">
                    {started ? t("resume") : t("read")}
                  </Button>
                  <button
                    onClick={() => remove(doc)}
                    className="font-sans text-xs text-[var(--text-faint)] hover:text-[var(--accent)] transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                  >
                    {t("delete")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pasteOpen && (
        <PasteModal
          t={t}
          onClose={() => setPasteOpen(false)}
          onLoad={async (title, author, text) => {
            const doc = await ingestPaste(title, author, text);
            setPasteOpen(false);
            onOpen(doc.id);
          }}
        />
      )}
    </div>
  );
}

function PasteModal({
  t,
  onClose,
  onLoad,
}: {
  t: T;
  onClose: () => void;
  onLoad: (title: string, author: string, text: string) => void | Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [text, setText] = useState("");
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const canLoad = text.trim().length > 30;

  return (
    <Modal onClose={onClose} wide>
      <div className="p-6 sm:p-7">
        <h3 className="font-display text-2xl mb-5" style={{ color: "var(--text)" }}>
          {t("pasteTitle")}
        </h3>
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="font-sans text-xs uppercase tracking-wide text-[var(--text-faint)]">
                {t("titleLabel")}
              </span>
              <input
                className="field mt-1 w-full px-3 py-2 font-body"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="…"
              />
            </label>
            <label className="block">
              <span className="font-sans text-xs uppercase tracking-wide text-[var(--text-faint)]">
                {t("authorLabel")}
              </span>
              <input
                className="field mt-1 w-full px-3 py-2 font-body"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="…"
              />
            </label>
          </div>
          <label className="block">
            <span className="font-sans text-xs uppercase tracking-wide text-[var(--text-faint)]">
              {t("textLabel")}
            </span>
            <textarea
              className="field mt-1 w-full px-3 py-3 font-body text-[1.02rem] leading-relaxed resize-y min-h-[220px]"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("textPlaceholder")}
              autoFocus
            />
          </label>
          <p className="font-sans text-xs text-[var(--text-faint)]">
            {wordCount} {t("words")}
          </p>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button variant="primary" disabled={!canLoad} onClick={() => onLoad(title, author, text)}>
            {t("load")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
