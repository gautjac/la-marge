import ePub, { type Book } from "epubjs";

export interface EpubSectionRaw {
  label: string;
  href: string;
  /** Sanitized inner HTML (body) for rendering. */
  html: string;
  /** Plain text for AI + progress. */
  text: string;
}

export interface EpubParsed {
  title: string;
  author?: string;
  sections: EpubSectionRaw[];
}

/** Strip scripts/styles and dangerous attributes; keep readable structure. */
function sanitize(rawHtml: string): { html: string; text: string } {
  const doc = new DOMParser().parseFromString(rawHtml, "text/html");

  doc.querySelectorAll("script, style, link, meta, iframe, object, embed").forEach((n) => n.remove());

  // Drop event handlers and external resource attrs we don't want.
  doc.querySelectorAll("*").forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) el.removeAttribute(attr.name);
      if (name === "style") el.removeAttribute(attr.name);
      if (name === "class") el.removeAttribute(attr.name);
      if (name === "id") el.removeAttribute(attr.name);
    });
  });

  // Neutralize images that point at archive-internal paths we can't resolve.
  doc.querySelectorAll("img").forEach((img) => {
    const alt = img.getAttribute("alt") || "";
    const fig = doc.createElement("p");
    fig.setAttribute("data-img", "1");
    fig.textContent = alt ? `❖ ${alt}` : "❖";
    img.replaceWith(fig);
  });

  const body = doc.body;
  const html = body ? body.innerHTML : "";
  const text = (body?.textContent || "").replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
  return { html, text };
}

function deriveLabel(idx: number, navTitle: string | undefined, fallbackHref: string): string {
  if (navTitle && navTitle.trim()) return navTitle.trim();
  const base = fallbackHref.split("/").pop()?.replace(/\.x?html?$/i, "") ?? `${idx + 1}`;
  return base.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function parseEpub(bytes: ArrayBuffer): Promise<EpubParsed> {
  const book: Book = ePub(bytes.slice(0));
  await book.ready;

  const meta = book.packaging?.metadata as { title?: string; creator?: string } | undefined;
  const title = (meta?.title || "Livre EPUB").trim();
  const author = meta?.creator ? String(meta.creator).trim() : undefined;

  // Build a href → nav-title map from the TOC for nice section labels.
  const navMap = new Map<string, string>();
  try {
    const nav = await book.loaded.navigation;
    const walk = (items: { href: string; label: string; subitems?: unknown }[]) => {
      for (const it of items) {
        if (it.href) {
          const key = it.href.split("#")[0];
          if (!navMap.has(key)) navMap.set(key, (it.label || "").trim());
        }
        if (Array.isArray(it.subitems)) walk(it.subitems as typeof items);
      }
    };
    if (nav?.toc) walk(nav.toc as { href: string; label: string }[]);
  } catch {
    /* nav optional */
  }

  const spineItems = (book.spine as unknown as { spineItems: { href: string; load: (fn: unknown) => Promise<Document>; unload: () => void }[] }).spineItems;

  const sections: EpubSectionRaw[] = [];
  let idx = 0;
  for (const item of spineItems) {
    try {
      const docContents = await item.load(book.load.bind(book));
      // item.load resolves to the section's document/body element.
      const el = docContents as unknown as HTMLElement;
      const rawHtml = el?.outerHTML || (el as unknown as { innerHTML?: string })?.innerHTML || "";
      const { html, text } = sanitize(rawHtml);
      item.unload();
      if (text.replace(/\s/g, "").length < 12) {
        idx++;
        continue; // skip near-empty front matter pages
      }
      const hrefKey = item.href.split("#")[0];
      sections.push({
        label: deriveLabel(sections.length, navMap.get(hrefKey), item.href),
        href: item.href,
        html,
        text,
      });
    } catch {
      /* skip unreadable spine item */
    }
    idx++;
  }

  book.destroy();

  if (sections.length === 0) {
    throw new Error("EPUB vide ou illisible.");
  }
  return { title, author, sections };
}
