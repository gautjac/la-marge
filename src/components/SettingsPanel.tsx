import type { T } from "../i18n";
import type { Lang, Settings, Theme } from "../types";
import { Button, Modal } from "./ui";

interface Props {
  t: T;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onClose: () => void;
}

const THEMES: { key: Theme; labelKey: "themePaper" | "themeSepia" | "themeNight"; swatch: string }[] = [
  { key: "paper", labelKey: "themePaper", swatch: "#f3ecdd" },
  { key: "sepia", labelKey: "themeSepia", swatch: "#ece0c6" },
  { key: "night", labelKey: "themeNight", swatch: "#181613" },
];

const FONTS: { key: Settings["readFont"]; label: string; css: string }[] = [
  { key: "read", label: "Spectral", css: '"Spectral", serif' },
  { key: "body", label: "Newsreader", css: '"Newsreader", serif' },
  { key: "display", label: "Fraunces", css: '"Fraunces", serif' },
];

export function SettingsPanel({ t, settings, onChange, onClose }: Props) {
  return (
    <Modal onClose={onClose}>
      <div className="p-6 sm:p-7">
        <h3 className="font-display text-2xl mb-6" style={{ color: "var(--text)" }}>
          {t("settings")}
        </h3>

        <div className="space-y-7">
          {/* theme */}
          <Row label={t("theme")}>
            <div className="flex gap-2">
              {THEMES.map((th) => (
                <button
                  key={th.key}
                  onClick={() => onChange({ theme: th.key })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-2 transition-all ${
                    settings.theme === th.key
                      ? "border-[var(--accent)]"
                      : "border-[var(--edge)] hover:border-[var(--text-faint)]"
                  }`}
                >
                  <span
                    className="h-7 w-7 rounded-full border border-black/10"
                    style={{ background: th.swatch }}
                  />
                  <span className="font-sans text-xs text-[var(--text-soft)]">{t(th.labelKey)}</span>
                </button>
              ))}
            </div>
          </Row>

          {/* font size */}
          <Row label={`${t("typeSize")} · ${settings.fontSize}px`}>
            <input
              type="range"
              min={16}
              max={28}
              step={1}
              value={settings.fontSize}
              onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
              className="w-full accent-[var(--accent)]"
            />
          </Row>

          {/* line height */}
          <Row label={`${t("lineSpacing")} · ${settings.lineHeight.toFixed(2)}`}>
            <input
              type="range"
              min={1.4}
              max={2.1}
              step={0.05}
              value={settings.lineHeight}
              onChange={(e) => onChange({ lineHeight: Number(e.target.value) })}
              className="w-full accent-[var(--accent)]"
            />
          </Row>

          {/* reading font */}
          <Row label={t("readingFont")}>
            <div className="flex gap-2">
              {FONTS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => onChange({ readFont: f.key })}
                  className={`flex-1 rounded-xl border px-3 py-2.5 transition-all ${
                    settings.readFont === f.key
                      ? "border-[var(--accent)]"
                      : "border-[var(--edge)] hover:border-[var(--text-faint)]"
                  }`}
                  style={{ fontFamily: f.css }}
                >
                  <span className="text-lg" style={{ color: "var(--text)" }}>
                    Aa
                  </span>
                  <span className="block font-sans text-[0.7rem] text-[var(--text-faint)] mt-0.5">
                    {f.label}
                  </span>
                </button>
              ))}
            </div>
          </Row>

          {/* gate required */}
          <Row label={t("requireGate")} hint={t("requireGateHint")}>
            <button
              onClick={() => onChange({ gateRequired: !settings.gateRequired })}
              className="relative h-7 w-12 rounded-full transition-colors"
              style={{ background: settings.gateRequired ? "var(--accent)" : "var(--edge)" }}
              aria-pressed={settings.gateRequired}
            >
              <span
                className="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all"
                style={{ left: settings.gateRequired ? "1.5rem" : "0.125rem" }}
              />
            </button>
          </Row>

          {/* language */}
          <Row label={t("language")}>
            <div className="flex gap-2">
              {(["fr", "en"] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => onChange({ lang: l })}
                  className={`rounded-full px-4 py-1.5 font-sans text-sm border transition-all ${
                    settings.lang === l
                      ? "text-white border-transparent"
                      : "border-[var(--edge)] text-[var(--text-soft)] hover:border-[var(--text-faint)]"
                  }`}
                  style={settings.lang === l ? { background: "var(--accent)" } : undefined}
                >
                  {l === "fr" ? "Français" : "English"}
                </button>
              ))}
            </div>
          </Row>
        </div>

        <div className="mt-8 flex justify-end">
          <Button variant="primary" onClick={onClose}>
            {t("close")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2">
        <p className="font-sans text-sm font-medium" style={{ color: "var(--text)" }}>
          {label}
        </p>
        {hint && <p className="font-sans text-xs text-[var(--text-faint)] mt-0.5">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
