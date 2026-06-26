import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { buildMarkdown, downloadText } from "../lib/export";
import type { T } from "../i18n";
import type { BookDoc, Highlight, Lang, Marginalia } from "../types";
import { Button, MarginMark, Pill } from "./ui";

interface Props {
  lang: Lang;
  t: T;
}

type Tab = "answers" | "highlights";

export function Carnet({ lang, t }: Props) {
  const docs = useLiveQuery(() => db.docs.toArray(), [], [] as BookDoc[]);
  const marginalia = useLiveQuery(
    () => db.marginalia.orderBy("createdAt").reverse().toArray(),
    [],
    [] as Marginalia[],
  );
  const highlights = useLiveQuery(
    () => db.highlights.orderBy("createdAt").reverse().toArray(),
    [],
    [] as Highlight[],
  );

  const [query, setQuery] = useState("");
  const [docFilter, setDocFilter] = useState<string>("all");
  const [tab, setTab] = useState<Tab>("answers");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const docMap = useMemo(() => {
    const m = new Map<string, BookDoc>();
    docs.forEach((d) => m.set(d.id, d));
    return m;
  }, [docs]);

  const q = query.trim().toLowerCase();
  const matchesDoc = (id: string) => docFilter === "all" || id === docFilter;

  const filteredMargin = marginalia.filter(
    (m) =>
      matchesDoc(m.docId) &&
      (!q ||
        m.question.toLowerCase().includes(q) ||
        m.answer.toLowerCase().includes(q) ||
        (m.relance ?? "").toLowerCase().includes(q) ||
        (docMap.get(m.docId)?.title ?? "").toLowerCase().includes(q)),
  );
  const filteredHl = highlights.filter(
    (h) =>
      matchesDoc(h.docId) &&
      (!q ||
        h.text.toLowerCase().includes(q) ||
        (h.note ?? "").toLowerCase().includes(q) ||
        (docMap.get(h.docId)?.title ?? "").toLowerCase().includes(q)),
  );

  const fmt = (ts: number) =>
    new Date(ts).toLocaleDateString(lang === "en" ? "en-CA" : "fr-CA", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const exportMd = () => {
    const md = buildMarkdown(docs, marginalia, highlights, lang);
    downloadText("carnet-la-marge.md", md);
  };

  const startEdit = (m: Marginalia) => {
    setEditing(m.id);
    setDraft(m.answer);
  };
  const saveEdit = async (m: Marginalia) => {
    await db.marginalia.update(m.id, { answer: draft.trim(), updatedAt: Date.now() });
    setEditing(null);
  };

  const removeHl = async (id: string) => {
    await db.highlights.delete(id);
  };

  const isEmpty = marginalia.length === 0 && highlights.length === 0;

  return (
    <div className="relative z-10 mx-auto max-w-3xl px-5 sm:px-8 py-10 animate-fadeIn">
      <header className="mb-7">
        <div className="flex items-center gap-3 mb-1">
          <MarginMark className="h-7 w-5" />
          <h2 className="font-display text-3xl sm:text-4xl" style={{ color: "var(--text)" }}>
            {t("carnetTitle")}
          </h2>
        </div>
        <p className="font-body text-[var(--text-soft)] ml-8">{t("carnetSub")}</p>
      </header>

      {isEmpty ? (
        <div className="rounded-2xl border border-dashed border-[var(--edge)] px-6 py-16 text-center">
          <p className="font-body text-lg text-[var(--text-soft)] max-w-sm mx-auto">{t("noMarginalia")}</p>
        </div>
      ) : (
        <>
          {/* controls */}
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <input
              className="field flex-1 min-w-[180px] px-3.5 py-2 font-body"
              placeholder={t("searchCarnet")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="field px-3 py-2 font-sans text-sm"
              value={docFilter}
              onChange={(e) => setDocFilter(e.target.value)}
            >
              <option value="all">{t("allBooks")}</option>
              {docs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
            <Button variant="soft" onClick={exportMd}>
              ↧ {t("exportMd")}
            </Button>
          </div>

          {/* tabs */}
          <div className="flex items-center gap-2 mb-6 border-b border-[var(--edge)]">
            <TabBtn active={tab === "answers"} onClick={() => setTab("answers")}>
              {t("questions")} <span className="opacity-60">· {filteredMargin.length}</span>
            </TabBtn>
            <TabBtn active={tab === "highlights"} onClick={() => setTab("highlights")}>
              {t("highlights")} <span className="opacity-60">· {filteredHl.length}</span>
            </TabBtn>
          </div>

          {tab === "answers" ? (
            <ul className="space-y-4">
              {filteredMargin.map((m) => {
                const book = docMap.get(m.docId);
                return (
                  <li
                    key={m.id}
                    className="rounded-2xl border border-[var(--edge)] bg-[var(--bg-warm)] p-5 shadow-page"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Pill>{book?.title ?? "—"}</Pill>
                        <span className="font-sans text-xs text-[var(--text-faint)]">{m.sectionLabel}</span>
                      </div>
                      <span className="font-sans text-xs text-[var(--text-faint)]">{fmt(m.createdAt)}</span>
                    </div>
                    <h3 className="font-display text-lg leading-snug mb-2" style={{ color: "var(--text)" }}>
                      {m.question}
                    </h3>
                    {editing === m.id ? (
                      <div>
                        <textarea
                          className="field w-full px-3 py-2 font-body min-h-[100px] resize-y"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          autoFocus
                        />
                        <div className="mt-2 flex justify-end gap-2">
                          <Button variant="ghost" onClick={() => setEditing(null)}>
                            {t("cancel")}
                          </Button>
                          <Button variant="primary" onClick={() => saveEdit(m)}>
                            {t("save")}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="font-body text-[1.02rem] leading-relaxed text-[var(--text)] whitespace-pre-wrap">
                        {m.answer}
                      </p>
                    )}
                    {m.relance && editing !== m.id && (
                      <div className="mt-3 rounded-xl border-l-2 border-[var(--accent)] bg-[var(--surface)] px-3.5 py-2.5">
                        <p className="font-sans text-[0.66rem] uppercase tracking-wide text-[var(--accent)] mb-0.5">
                          {t("relanceLabel")}
                        </p>
                        <p className="font-body italic text-[var(--text-soft)] text-sm">{m.relance}</p>
                      </div>
                    )}
                    {editing !== m.id && (
                      <div className="mt-3">
                        <button
                          onClick={() => startEdit(m)}
                          className="font-sans text-xs text-[var(--text-faint)] hover:text-[var(--accent)]"
                        >
                          {t("editAnswer")}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
              {filteredMargin.length === 0 && (
                <p className="font-body italic text-[var(--text-faint)] py-8 text-center">—</p>
              )}
            </ul>
          ) : (
            <ul className="space-y-3">
              {filteredHl.map((h) => {
                const book = docMap.get(h.docId);
                return (
                  <li
                    key={h.id}
                    className="group rounded-xl border border-[var(--edge)] bg-[var(--bg-warm)] p-4 shadow-page"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Pill>{book?.title ?? "—"}</Pill>
                        <span className="font-sans text-xs text-[var(--text-faint)]">{h.sectionLabel}</span>
                      </div>
                      <button
                        onClick={() => removeHl(h.id)}
                        className="font-sans text-xs text-[var(--text-faint)] hover:text-[var(--accent)] opacity-0 group-hover:opacity-100 focus:opacity-100"
                      >
                        {t("delete")}
                      </button>
                    </div>
                    <blockquote
                      className="font-body text-[1.02rem] leading-relaxed pl-3"
                      style={{
                        borderLeft: `3px solid ${h.color === "rouge" ? "var(--accent)" : "var(--marker)"}`,
                        color: "var(--text)",
                      }}
                    >
                      {h.text}
                    </blockquote>
                    {h.note && (
                      <p className="mt-2 font-hand text-lg text-[var(--accent)] pl-3">{h.note}</p>
                    )}
                  </li>
                );
              })}
              {filteredHl.length === 0 && (
                <p className="font-body italic text-[var(--text-faint)] py-8 text-center">—</p>
              )}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`font-sans text-sm px-3 py-2 -mb-px border-b-2 transition-colors ${
        active
          ? "border-[var(--accent)] text-[var(--text)]"
          : "border-transparent text-[var(--text-faint)] hover:text-[var(--text-soft)]"
      }`}
    >
      {children}
    </button>
  );
}
