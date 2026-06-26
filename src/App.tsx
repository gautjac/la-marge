import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, DEFAULT_SETTINGS, saveSettings } from "./db";
import { makeT } from "./i18n";
import type { Settings } from "./types";
import { Carnet } from "./components/Carnet";
import { Library } from "./components/Library";
import { Onboarding } from "./components/Onboarding";
import { Reader } from "./components/Reader";
import { SettingsPanel } from "./components/SettingsPanel";
import { MarginMark } from "./components/ui";

type View = { name: "library" } | { name: "carnet" } | { name: "reader"; docId: string };

export default function App() {
  const stored = useLiveQuery(() => db.settings.get("app"), [], undefined);
  const settings: Settings = stored ? { ...DEFAULT_SETTINGS, ...stored } : DEFAULT_SETTINGS;
  const [view, setView] = useState<View>({ name: "library" });
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Seed default settings once if missing.
  useEffect(() => {
    if (stored === undefined) {
      void db.settings.get("app").then((s) => {
        if (!s) void db.settings.put(DEFAULT_SETTINGS);
      });
    }
  }, [stored]);

  const lang = settings.lang;
  const t = makeT(lang);

  // apply theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const color = settings.theme === "night" ? "#181613" : settings.theme === "sepia" ? "#ece0c6" : "#f3ecdd";
      meta.setAttribute("content", color);
    }
  }, [settings.theme]);

  const readerDoc = useLiveQuery(
    () => (view.name === "reader" ? db.docs.get(view.docId) : undefined),
    [view],
    undefined,
  );

  const patchSettings = (patch: Partial<Settings>) => {
    void saveSettings(patch);
  };

  if (!settings.onboarded) {
    return <Onboarding lang={lang} t={t} onDone={() => patchSettings({ onboarded: true })} />;
  }

  // reader is full-screen (its own chrome)
  if (view.name === "reader" && readerDoc) {
    return (
      <Reader
        lang={lang}
        t={t}
        doc={readerDoc}
        settings={settings}
        onBack={() => setView({ name: "library" })}
      />
    );
  }

  return (
    <div className="relative z-10 min-h-[100dvh]">
      <nav className="sticky top-0 z-20 border-b border-[var(--edge)] bg-[var(--bg)]/85 backdrop-blur">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 h-16 flex items-center justify-between gap-3">
          <button
            onClick={() => setView({ name: "library" })}
            className="flex items-center gap-2.5 group"
          >
            <MarginMark className="h-7 w-5 transition-transform group-hover:-rotate-3" />
            <div className="text-left leading-none">
              <span className="font-display text-xl tracking-tight" style={{ color: "var(--text)" }}>
                La Marge
              </span>
              <span className="block font-hand text-base text-[var(--accent)] -mt-0.5">
                {t("tagline")}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1 sm:gap-2">
            <NavBtn active={view.name === "library"} onClick={() => setView({ name: "library" })}>
              {t("library")}
            </NavBtn>
            <NavBtn active={view.name === "carnet"} onClick={() => setView({ name: "carnet" })}>
              {t("carnet")}
            </NavBtn>
            <button
              onClick={() => setSettingsOpen(true)}
              className="ml-1 h-9 w-9 grid place-items-center rounded-full border border-[var(--edge)] text-[var(--text-soft)] hover:text-[var(--text)] hover:border-[var(--text-faint)] transition-colors"
              aria-label={t("settings")}
              title={t("settings")}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      <main>
        {view.name === "carnet" ? (
          <Carnet lang={lang} t={t} />
        ) : (
          <Library lang={lang} t={t} onOpen={(docId) => setView({ name: "reader", docId })} />
        )}
      </main>

      <footer className="relative z-10 mx-auto max-w-5xl px-8 py-10 text-center">
        <p className="font-hand text-lg text-[var(--text-faint)]">
          {lang === "en"
            ? "Read slowly. Answer honestly. Keep the margin."
            : "Lire lentement. Répondre franchement. Garder la marge."}
        </p>
      </footer>

      {settingsOpen && (
        <SettingsPanel
          t={t}
          settings={settings}
          onChange={patchSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

function NavBtn({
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
      className={`font-sans text-sm px-3 py-1.5 rounded-full transition-colors ${
        active
          ? "text-white"
          : "text-[var(--text-soft)] hover:text-[var(--text)]"
      }`}
      style={active ? { background: "var(--accent)" } : undefined}
    >
      {children}
    </button>
  );
}
