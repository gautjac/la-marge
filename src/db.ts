import Dexie, { type Table } from "dexie";
import type { BookDoc, Highlight, Marginalia, Settings } from "./types";

class LaMargeDB extends Dexie {
  docs!: Table<BookDoc, string>;
  marginalia!: Table<Marginalia, string>;
  highlights!: Table<Highlight, string>;
  settings!: Table<Settings, string>;

  constructor() {
    super("la-marge");
    this.version(1).stores({
      docs: "id, kind, updatedAt, createdAt, title",
      marginalia: "id, docId, sectionIndex, createdAt",
      highlights: "id, docId, sectionIndex, createdAt",
      settings: "id",
    });
  }
}

export const db = new LaMargeDB();

export const DEFAULT_SETTINGS: Settings = {
  id: "app",
  lang: "fr",
  theme: "paper",
  fontSize: 20,
  lineHeight: 1.7,
  readFont: "read",
  onboarded: false,
  gateRequired: true,
};

export async function getSettings(): Promise<Settings> {
  const s = await db.settings.get("app");
  if (s) return { ...DEFAULT_SETTINGS, ...s };
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const cur = await getSettings();
  await db.settings.put({ ...cur, ...patch, id: "app" });
}

export function newId(prefix = "x"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
