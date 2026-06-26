export type Lang = "fr" | "en";
export type Theme = "paper" | "sepia" | "night";
export type DocKind = "paste" | "epub" | "pdf";

/** A reading unit the reader advances through and is questioned on. */
export interface Section {
  /** Stable index within the document (0-based). */
  index: number;
  /** Human label, e.g. "Chapitre 3" or "p. 12–18". */
  label: string;
  /**
   * Plain text of the section, used for question generation and (for paste/epub)
   * for rendering. For PDF, text is extracted for the AI but rendering is by page.
   */
  text: string;
  /**
   * For EPUB: the spine href to display. For PDF: the 1-based page range start.
   */
  ref?: string;
  /** For PDF sections: inclusive page range [start, end] (1-based). */
  pages?: [number, number];
  /** Approximate character count, for progress weighting. */
  chars: number;
}

export interface BookDoc {
  id: string;
  kind: DocKind;
  title: string;
  author?: string;
  /** Total section count. */
  sectionCount: number;
  /** Sections metadata (text included for paste/epub; for pdf, AI text per range). */
  sections: Section[];
  /** Stored raw bytes for epub/pdf so the book persists offline. */
  fileBytes?: ArrayBuffer;
  fileType?: string;
  /** For paste docs, the whole text is in sections; no bytes needed. */
  createdAt: number;
  updatedAt: number;
  /** Reading progress. */
  currentSection: number;
  /** For scroll docs, last scroll fraction within current section [0..1]. */
  scrollFrac?: number;
  /** Sections the reader has responded to (answered the question). */
  respondedSections: number[];
}

/** A saved Socratic question + the reader's own-words answer = marginalia. */
export interface Marginalia {
  id: string;
  docId: string;
  sectionIndex: number;
  sectionLabel: string;
  question: string;
  anchor: string;
  invitation: string;
  answer: string;
  /** Claude's optional non-judgmental reflection. */
  relance?: string;
  createdAt: number;
  updatedAt: number;
}

/** A reader-selected highlight, with optional note. */
export interface Highlight {
  id: string;
  docId: string;
  sectionIndex: number;
  sectionLabel: string;
  /** The highlighted text. */
  text: string;
  /** Optional margin note. */
  note?: string;
  /** Color key. */
  color: "marker" | "rouge";
  createdAt: number;
}

export interface Settings {
  id: "app";
  lang: Lang;
  theme: Theme;
  /** Reading type scale in px. */
  fontSize: number;
  /** Line height multiplier. */
  lineHeight: number;
  /** Reading font family key. */
  readFont: "read" | "body" | "display";
  /** Onboarding completed. */
  onboarded: boolean;
  /** When true, the gate hard-blocks advancing until answered. */
  gateRequired: boolean;
}
