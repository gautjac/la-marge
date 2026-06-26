import type { Lang } from "./types";

export interface QuestionResult {
  question: string;
  anchor: string;
  invitation: string;
}
export interface RelanceResult {
  relance: string;
}

interface QuestionArgs {
  lang: Lang;
  title?: string;
  author?: string;
  sectionLabel?: string;
  passage: string;
  asked?: string[];
}
interface RelanceArgs {
  lang: Lang;
  question: string;
  answer: string;
  passage?: string;
}

/**
 * The engine streams NDJSON: keepalive heartbeats (bare newlines) keep the
 * connection alive during the Opus call, then a final JSON line carries
 * { result } or { error }. We read the stream to its end and parse the last
 * non-empty line.
 */
async function callStream<T>(payload: Record<string, unknown>, lang: Lang): Promise<T> {
  const en = lang === "en";
  const res = await fetch("/api/marginalia", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const raw = await res.text();
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const last = lines[lines.length - 1] ?? "";

  let parsed: { result?: T; error?: string } | null = null;
  try {
    parsed = last ? (JSON.parse(last) as { result?: T; error?: string }) : null;
  } catch {
    parsed = null;
  }

  const invalid = en ? "Invalid response from the server." : "Réponse invalide du serveur.";
  if (!res.ok) {
    const fallback = en ? `Error ${res.status}` : `Erreur ${res.status}`;
    throw new Error(parsed?.error || fallback);
  }
  if (!parsed) throw new Error(invalid);
  if (parsed.error) throw new Error(parsed.error);
  if (parsed.result !== undefined) return parsed.result;
  throw new Error(invalid);
}

export function fetchQuestion(args: QuestionArgs): Promise<QuestionResult> {
  return callStream<QuestionResult>({ mode: "question", ...args }, args.lang);
}

export function fetchRelance(args: RelanceArgs): Promise<RelanceResult> {
  return callStream<RelanceResult>({ mode: "relance", ...args }, args.lang);
}
