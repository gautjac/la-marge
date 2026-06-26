import type { Context } from "@netlify/functions";
import {
  generateQuestion,
  generateRelance,
  type Lang,
  type QuestionRequest,
  type RelanceRequest,
} from "./lib/socrate.ts";

interface Body extends Partial<QuestionRequest>, Partial<RelanceRequest> {
  mode: "question" | "relance";
  lang: Lang;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export default async (req: Request, _context: Context) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const lang: Lang = body.lang === "en" ? "en" : "fr";
  const mode = body.mode;

  if (mode !== "question" && mode !== "relance") {
    return json({ error: "Unknown mode" }, 400);
  }

  // The Opus question call can run ~20–45s — longer than the synchronous proxy's
  // idle timeout. We stream NDJSON: a keepalive heartbeat (bare newline) every 3s
  // keeps the connection live, then a final {result|error} line carries the
  // payload. The client reads to end-of-stream and parses the last JSON line.
  const enc = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let done = false;
      const beat = setInterval(() => {
        if (!done) {
          try {
            controller.enqueue(enc.encode("\n"));
          } catch {
            /* closed */
          }
        }
      }, 3000);

      const finish = (payload: Record<string, unknown>) => {
        done = true;
        clearInterval(beat);
        try {
          controller.enqueue(enc.encode(JSON.stringify(payload) + "\n"));
        } catch {
          /* closed */
        }
        controller.close();
      };

      try {
        if (mode === "question") {
          const result = await generateQuestion({
            lang,
            title: body.title,
            author: body.author,
            sectionLabel: body.sectionLabel,
            passage: body.passage ?? "",
            asked: body.asked,
          });
          finish({ result });
        } else {
          const result = await generateRelance({
            lang,
            question: body.question ?? "",
            answer: body.answer ?? "",
            passage: body.passage,
          });
          finish({ result });
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : lang === "en" ? "Unknown error" : "Erreur inconnue";
        finish({ error: message });
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
};
