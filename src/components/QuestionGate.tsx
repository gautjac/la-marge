import { useEffect, useRef, useState } from "react";
import { fetchQuestion, fetchRelance, type QuestionResult } from "../api";
import { db, newId } from "../db";
import type { T } from "../i18n";
import type { BookDoc, Lang, Marginalia, Section } from "../types";
import { Button, MarginMark, Spinner } from "./ui";

interface Props {
  lang: Lang;
  t: T;
  doc: BookDoc;
  section: Section;
  gateRequired: boolean;
  existing?: Marginalia;
  onClose: () => void;
  onAnswered: () => void;
  onSkip: () => void;
}

export function QuestionGate({
  lang,
  t,
  doc,
  section,
  gateRequired,
  existing,
  onClose,
  onAnswered,
  onSkip,
}: Props) {
  const [q, setQ] = useState<QuestionResult | null>(
    existing
      ? { question: existing.question, anchor: existing.anchor, invitation: existing.invitation }
      : null,
  );
  const [loading, setLoading] = useState(!existing);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState(existing?.answer ?? "");
  const [relance, setRelance] = useState(existing?.relance ?? "");
  const [relancing, setRelancing] = useState(false);
  const [saved, setSaved] = useState(!!existing);
  const askedOnce = useRef(false);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const askedQuestions = async () => {
    const all = await db.marginalia.where("docId").equals(doc.id).toArray();
    return all.map((m) => m.question);
  };

  const generate = async () => {
    setLoading(true);
    setError(null);
    setRelance("");
    setSaved(false);
    try {
      const asked = await askedQuestions();
      const res = await fetchQuestion({
        lang,
        title: doc.title,
        author: doc.author,
        sectionLabel: section.label,
        passage: section.text,
        asked,
      });
      setQ(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!existing && !askedOnce.current) {
      askedOnce.current = true;
      generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (!q || answer.trim().length < 2) return;
    const now = Date.now();
    const record: Marginalia = existing
      ? { ...existing, answer: answer.trim(), updatedAt: now, question: q.question, anchor: q.anchor, invitation: q.invitation }
      : {
          id: newId("m"),
          docId: doc.id,
          sectionIndex: section.index,
          sectionLabel: section.label,
          question: q.question,
          anchor: q.anchor,
          invitation: q.invitation,
          answer: answer.trim(),
          createdAt: now,
          updatedAt: now,
        };
    await db.marginalia.put(record);

    // mark section responded
    const fresh = await db.docs.get(doc.id);
    if (fresh && !fresh.respondedSections.includes(section.index)) {
      fresh.respondedSections = [...fresh.respondedSections, section.index].sort((a, b) => a - b);
      fresh.updatedAt = now;
      await db.docs.put(fresh);
    }
    setSaved(true);
    onAnswered();

    // fire-and-reflect: a gentle relance
    setRelancing(true);
    try {
      const r = await fetchRelance({
        lang,
        question: q.question,
        answer: answer.trim(),
        passage: section.text.slice(0, 2000),
      });
      if (r.relance) {
        setRelance(r.relance);
        await db.marginalia.update(record.id, { relance: r.relance, updatedAt: Date.now() });
      }
    } catch {
      /* relance is optional, never blocks */
    } finally {
      setRelancing(false);
    }
  };

  const canContinue = saved || (!gateRequired && true);

  return (
    <div className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center p-0 sm:p-5">
      <div
        className="absolute inset-0 animate-fadeIn"
        style={{ background: "color-mix(in srgb, var(--bg) 30%, rgba(20,16,12,0.72))", backdropFilter: "blur(3px)" }}
      />
      <div className="relative w-full sm:max-w-xl bg-[var(--panel)] sm:rounded-2xl border-t sm:border border-[var(--edge)] shadow-lift animate-riseIn overflow-y-auto max-h-screen sm:max-h-[92vh]">
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between mb-1">
            <div className="flex items-center gap-2">
              <MarginMark className="h-7 w-5" />
              <span className="font-sans text-xs uppercase tracking-[0.18em] text-[var(--text-faint)]">
                {t("gateTitle")}
              </span>
            </div>
            <span className="font-sans text-xs text-[var(--text-faint)]">{section.label}</span>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <Spinner label={t("thinking")} />
            </div>
          ) : error ? (
            <div className="py-8 text-center">
              <p className="font-body text-[var(--accent)] mb-4">{error}</p>
              <Button variant="soft" onClick={generate}>
                {t("retry")}
              </Button>
            </div>
          ) : q ? (
            <div className="animate-fadeIn">
              {q.anchor && (
                <p className="mt-4 font-body italic text-[var(--text-faint)] text-sm fr-quotes">
                  {q.anchor}
                </p>
              )}
              <h3
                className="mt-2 font-display text-2xl sm:text-[1.7rem] leading-snug"
                style={{ color: "var(--text)" }}
              >
                {q.question}
              </h3>
              {q.invitation && (
                <p className="mt-3 font-body text-[var(--text-soft)]">{q.invitation}</p>
              )}

              <div className="mt-6">
                <label className="font-sans text-xs uppercase tracking-wide text-[var(--text-faint)]">
                  {t("yourAnswer")}
                </label>
                <textarea
                  ref={taRef}
                  className="field mt-1.5 w-full px-3.5 py-3 font-body text-[1.05rem] leading-relaxed resize-y min-h-[130px]"
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    if (saved) setSaved(false);
                  }}
                  placeholder={t("answerPlaceholder")}
                  autoFocus
                />
              </div>

              {(relance || relancing) && (
                <div className="mt-5 rounded-xl border-l-2 border-[var(--accent)] bg-[var(--surface)] px-4 py-3 animate-fadeIn">
                  <p className="font-sans text-[0.7rem] uppercase tracking-wide text-[var(--accent)] mb-1">
                    {t("relanceLabel")}
                  </p>
                  {relancing && !relance ? (
                    <Spinner />
                  ) : (
                    <p className="font-body italic text-[var(--text-soft)] leading-relaxed">{relance}</p>
                  )}
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  {!saved && (
                    <Button variant="ghost" onClick={generate} disabled={loading}>
                      ↻ {t("regenerate")}
                    </Button>
                  )}
                  {!gateRequired && !saved && (
                    <button
                      onClick={onSkip}
                      className="font-sans text-xs text-[var(--text-faint)] hover:text-[var(--text-soft)] underline underline-offset-2"
                    >
                      {t("skipGate")}
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  {!saved ? (
                    <Button variant="primary" disabled={answer.trim().length < 2} onClick={save}>
                      {t("saveAnswer")}
                    </Button>
                  ) : (
                    <Button variant="primary" onClick={canContinue ? onClose : undefined}>
                      ✓ {t("continue")}
                    </Button>
                  )}
                </div>
              </div>
              {saved && (
                <p className="mt-3 font-hand text-lg text-[var(--accent)] text-right">
                  {t("answered")} ✓
                </p>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
