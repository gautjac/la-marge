import { useState } from "react";
import type { T } from "../i18n";
import type { Lang } from "../types";
import { Button, MarginMark } from "./ui";

interface Props {
  lang: Lang;
  t: T;
  onDone: () => void;
}

export function Onboarding({ lang, t, onDone }: Props) {
  const [step, setStep] = useState(0);
  const en = lang === "en";

  const steps = [
    {
      kicker: en ? "Welcome to" : "Bienvenue à",
      title: "La Marge",
      body: en
        ? "A reading companion built to kill passive reading. You'll read in calm, the way a good book deserves — then the margin will ask you something."
        : "Une compagne de lecture faite pour tuer la lecture passive. Vous lirez au calme, comme un beau livre le mérite — puis la marge vous demandera quelque chose.",
    },
    {
      kicker: en ? "The one rule" : "La seule règle",
      title: en ? "Answer to advance" : "Répondre pour avancer",
      body: en
        ? "At the end of each section, you get ONE Socratic question — not a quiz, a question that forces you to think. Answer in your own words to keep going."
        : "À la fin de chaque section, vous recevez UNE question socratique — pas un quiz, une question qui force à penser. Répondez dans vos propres mots pour continuer.",
    },
    {
      kicker: en ? "What you keep" : "Ce que vous gardez",
      title: en ? "Marginalia you own" : "Une marginalia bien à vous",
      body: en
        ? "Your answers and your highlights are saved forever in your Carnet — searchable, exportable, entirely local to this device. Nothing leaves but the question call."
        : "Vos réponses et vos surlignements sont gardés pour toujours dans votre Carnet — cherchables, exportables, entièrement locaux à cet appareil. Rien ne sort, sauf l'appel pour la question.",
    },
  ];

  const s = steps[step];
  const last = step === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5">
      <div className="absolute inset-0" style={{ background: "var(--bg)" }} />
      <div className="relative w-full max-w-md text-center animate-riseIn">
        <div className="flex justify-center mb-5">
          <MarginMark className="h-12 w-7" />
        </div>
        <p className="font-sans text-xs uppercase tracking-[0.2em] text-[var(--text-faint)] mb-2">
          {s.kicker}
        </p>
        <h2 className="font-display text-4xl mb-4" style={{ color: "var(--text)" }}>
          {s.title}
        </h2>
        <p className="font-body text-lg leading-relaxed text-[var(--text-soft)] mb-8">{s.body}</p>

        <div className="flex items-center justify-center gap-2 mb-8" aria-hidden>
          {steps.map((_, i) => (
            <span
              key={i}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: i === step ? 22 : 7,
                background: i === step ? "var(--accent)" : "var(--edge)",
              }}
            />
          ))}
        </div>

        <div className="flex items-center justify-center gap-3">
          <Button variant="ghost" onClick={onDone}>
            {t("onbSkip")}
          </Button>
          {last ? (
            <Button variant="primary" onClick={onDone}>
              {t("onbStart")}
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setStep((x) => x + 1)}>
              {t("onbNext")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
