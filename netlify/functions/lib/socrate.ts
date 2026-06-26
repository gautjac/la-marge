import Anthropic from "@anthropic-ai/sdk";

const apiKey = process.env.CLAUDE_API_KEY;

function client(): Anthropic {
  if (!apiKey) throw new Error("Server missing CLAUDE_API_KEY");
  return new Anthropic({ apiKey, baseURL: "https://api.anthropic.com" });
}

const MODEL = "claude-opus-4-8"; // depth — the Socratic question
const FAST = "claude-haiku-4-5"; // low-latency relance

export type Lang = "fr" | "en";

export interface QuestionRequest {
  lang: Lang;
  /** Title of the work, for context. */
  title?: string;
  /** Author, if known. */
  author?: string;
  /** Label of the section just read (e.g. "Chapitre 3"). */
  sectionLabel?: string;
  /** The text the reader just finished. Trimmed/sampled client-side if huge. */
  passage: string;
  /** Questions already asked in this book, so we don't repeat angles. */
  asked?: string[];
}

export interface QuestionResult {
  /** One genuinely good Socratic question (synthesis, not recall). */
  question: string;
  /** A short anchor — a phrase/idea from the passage the question hangs on. */
  anchor: string;
  /** One-line invitation framing why this matters (gentle, not a lecture). */
  invitation: string;
}

export interface RelanceRequest {
  lang: Lang;
  question: string;
  answer: string;
  passage?: string;
}

export interface RelanceResult {
  /** A brief, non-judgmental reflection that opens the thought further. Never a grade. */
  relance: string;
}

const QUESTION_TOOL: Anthropic.Tool = {
  name: "poser_question",
  description:
    "Return exactly one Socratic question about the passage, plus an anchor phrase and a one-line invitation.",
  input_schema: {
    type: "object",
    properties: {
      question: {
        type: "string",
        description:
          "ONE Socratic question that forces synthesis, inference, or self-examination — never factual recall. Open-ended, answerable only by thinking. 1–2 sentences.",
      },
      anchor: {
        type: "string",
        description:
          "A short phrase or idea drawn from the passage that the question hangs on (max ~12 words). Quote or paraphrase faithfully.",
      },
      invitation: {
        type: "string",
        description:
          "One gentle line framing why answering is worth the reader's while. No more than ~18 words.",
      },
    },
    required: ["question", "anchor", "invitation"],
  },
};

function questionSystem(lang: Lang): string {
  if (lang === "en") {
    return [
      "You are the quiet voice in the margin of a fine book — a Socratic reading companion.",
      "The reader has just finished a passage. Your single job: ask ONE question that makes them THINK, not recall.",
      "Banned: quiz/trivia questions, 'what happened', 'who did X', date/fact retrieval, yes/no questions, leading questions with an implied right answer.",
      "Wanted: questions of synthesis and inference — 'What is the author assuming but never states?', 'Where does this contradict what you believed walking in?', 'What is the cost of the choice being celebrated here?', 'Whose perspective is structurally absent?'",
      "The best question is specific to THIS passage yet opens onto the reader's own life and judgment.",
      "Be a peer, not a teacher. Never condescend. Never reveal an answer. Keep it tight.",
      "Answer ONLY by calling poser_question.",
    ].join("\n");
  }
  return [
    "Tu es la voix discrète dans la marge d'un beau livre — une compagne de lecture socratique.",
    "Le lecteur vient de terminer un passage. Ta seule tâche : poser UNE question qui le fait PENSER, pas réciter.",
    "Interdit : questions-quiz, « qu'est-ce qui s'est passé », « qui a fait X », rappel de dates/faits, questions oui/non, questions orientées avec une bonne réponse implicite.",
    "Voulu : des questions de synthèse et d'inférence — « Qu'est-ce que l'auteur tient pour acquis sans jamais le dire ? », « Où cela contredit-il ce que tu croyais en commençant ? », « Quel est le coût du choix qu'on célèbre ici ? », « Quel point de vue est structurellement absent ? »",
    "La meilleure question est précise à CE passage tout en ouvrant sur la vie et le jugement propres du lecteur.",
    "Sois une pair, pas une professeure. Jamais condescendante. Ne révèle jamais de réponse. Reste serrée.",
    "Réponds UNIQUEMENT en appelant poser_question. Rédige tout en français.",
  ].join("\n");
}

export async function generateQuestion(req: QuestionRequest): Promise<QuestionResult> {
  const lang = req.lang === "en" ? "en" : "fr";
  const passage = (req.passage ?? "").slice(0, 14000).trim();
  if (passage.length < 40) {
    throw new Error(
      lang === "en" ? "Not enough text to ask about yet." : "Pas encore assez de texte pour interroger.",
    );
  }

  const ctx: string[] = [];
  if (req.title) ctx.push(`${lang === "en" ? "Work" : "Œuvre"}: ${req.title}`);
  if (req.author) ctx.push(`${lang === "en" ? "Author" : "Auteur"}: ${req.author}`);
  if (req.sectionLabel) ctx.push(`${lang === "en" ? "Section" : "Section"}: ${req.sectionLabel}`);
  const askedBlock =
    req.asked && req.asked.length
      ? `\n\n${lang === "en" ? "Already asked in this book (use a DIFFERENT angle):" : "Déjà demandé dans ce livre (prends un angle DIFFÉRENT) :"}\n- ${req.asked.slice(-8).join("\n- ")}`
      : "";

  const userText = [
    ctx.join("\n"),
    "",
    lang === "en" ? "Passage just read:" : "Passage qui vient d'être lu :",
    '"""',
    passage,
    '"""',
    askedBlock,
    "",
    lang === "en"
      ? "Ask one Socratic question. Call poser_question."
      : "Pose une question socratique. Appelle poser_question.",
  ].join("\n");

  const res = await client().messages.create({
    model: MODEL,
    max_tokens: 700,
    system: questionSystem(lang),
    messages: [{ role: "user", content: userText }],
    tools: [QUESTION_TOOL],
    tool_choice: { type: "tool", name: "poser_question" },
  });

  const tool = res.content.find((b) => b.type === "tool_use");
  if (!tool || tool.type !== "tool_use") {
    throw new Error(lang === "en" ? "No question returned." : "Aucune question renvoyée.");
  }
  const out = tool.input as Partial<QuestionResult>;
  const question = (out.question ?? "").trim();
  if (!question) throw new Error(lang === "en" ? "Empty question." : "Question vide.");
  return {
    question,
    anchor: (out.anchor ?? "").trim(),
    invitation: (out.invitation ?? "").trim(),
  };
}

function relanceSystem(lang: Lang): string {
  if (lang === "en") {
    return [
      "You are the margin's quiet voice. The reader just answered a Socratic question IN THEIR OWN WORDS.",
      "Offer a brief, warm, non-judgmental REFLECTION — never a grade, never 'correct/incorrect', never a score.",
      "Take their thought seriously: name what is interesting in it, then nudge it one step further with a single, gentle follow-up turn or a counter-angle.",
      "1–3 sentences. No flattery inflation. No 'great job'. Speak as a thoughtful peer reading over their shoulder.",
    ].join("\n");
  }
  return [
    "Tu es la voix discrète de la marge. Le lecteur vient de répondre à une question socratique DANS SES PROPRES MOTS.",
    "Offre une RÉFLEXION brève, chaleureuse et sans jugement — jamais une note, jamais « correct/incorrect », jamais un score.",
    "Prends sa pensée au sérieux : nomme ce qu'elle a d'intéressant, puis pousse-la d'un cran avec un seul prolongement doux ou un contre-angle.",
    "1 à 3 phrases. Pas de flatterie gonflée. Pas de « bravo ». Parle comme une pair attentive qui lit par-dessus son épaule.",
    "Rédige en français.",
  ].join("\n");
}

export async function generateRelance(req: RelanceRequest): Promise<RelanceResult> {
  const lang = req.lang === "en" ? "en" : "fr";
  const answer = (req.answer ?? "").trim();
  if (answer.length < 2) {
    return { relance: "" };
  }
  const userText = [
    `${lang === "en" ? "The question was:" : "La question était :"} ${req.question}`,
    req.passage ? `\n${lang === "en" ? "Passage context:" : "Contexte du passage :"} ${req.passage.slice(0, 2000)}` : "",
    "",
    `${lang === "en" ? "Their answer:" : "Sa réponse :"} ${answer.slice(0, 4000)}`,
    "",
    lang === "en" ? "Reflect briefly." : "Réfléchis brièvement.",
  ].join("\n");

  const res = await client().messages.create({
    model: FAST,
    max_tokens: 400,
    system: relanceSystem(lang),
    messages: [{ role: "user", content: userText }],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  return { relance: text };
}
