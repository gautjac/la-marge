import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Button({
  children,
  variant = "ghost",
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "soft" | "danger";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-sans font-medium text-[0.92rem] px-4 py-2 transition-all duration-200 disabled:opacity-45 disabled:cursor-not-allowed select-none";
  const variants: Record<string, string> = {
    primary:
      "text-white shadow-[0_2px_0_color-mix(in_srgb,var(--accent)_60%,black)] hover:-translate-y-px active:translate-y-0",
    ghost:
      "border border-[var(--edge)] text-[var(--text-soft)] hover:text-[var(--text)] hover:border-[var(--text-faint)] bg-transparent",
    soft: "bg-[var(--surface)] border border-[var(--edge)] text-[var(--text)] hover:border-[var(--text-faint)]",
    danger:
      "border border-[var(--edge)] text-[var(--accent)] hover:bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]",
  };
  const style =
    variant === "primary" ? { background: "var(--accent)" } : undefined;
  return (
    <button className={`${base} ${variants[variant]} ${className}`} style={style} {...rest}>
      {children}
    </button>
  );
}

export function Pill({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.72rem] font-sans tracking-wide ${
        active
          ? "text-white"
          : "text-[var(--text-faint)] border border-[var(--edge)]"
      }`}
      style={active ? { background: "var(--accent)" } : undefined}
    >
      {children}
    </span>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-[var(--text-faint)] font-sans text-sm">
      <span className="flex gap-1" aria-hidden>
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulseDot" style={{ animationDelay: "0ms" }} />
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulseDot" style={{ animationDelay: "180ms" }} />
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulseDot" style={{ animationDelay: "360ms" }} />
      </span>
      {label && <span>{label}</span>}
    </div>
  );
}

/** A tiny inline "margin mark" glyph used as a section divider / accent. */
export function MarginMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 40" className={className} fill="none" aria-hidden>
      <path
        d="M5 6 C 1 16, 1 26, 7 35"
        stroke="var(--accent)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="8.5" cy="31" r="2.6" fill="var(--accent)" />
    </svg>
  );
}

export function Modal({
  children,
  onClose,
  wide = false,
}: {
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px] animate-fadeIn" />
      <div
        className={`relative w-full ${wide ? "max-w-2xl" : "max-w-lg"} rounded-2xl border border-[var(--edge)] bg-[var(--panel)] shadow-lift animate-riseIn max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
        style={{ scrollbarGutter: "stable" }}
      >
        {children}
      </div>
    </div>
  );
}
