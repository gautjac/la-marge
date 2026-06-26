/** Escape a string for use in a RegExp. */
function escapeReg(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Wrap every occurrence of each highlighted text fragment inside a container's
 * text nodes with <mark> elements. Works on rendered HTML/text without needing
 * exact offsets (robust to re-render). Longer fragments are applied first so a
 * shorter one doesn't pre-empt a longer overlapping match.
 */
export function applyHighlights(
  root: HTMLElement,
  highlights: { text: string; color: "marker" | "rouge"; id: string }[],
) {
  if (!highlights.length) return;
  const sorted = [...highlights]
    .filter((h) => h.text && h.text.trim().length >= 2)
    .sort((a, b) => b.text.length - a.text.length);

  for (const h of sorted) {
    const needle = h.text.trim();
    const re = new RegExp(escapeReg(needle), "g");
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest("mark.lm-hl")) return NodeFilter.FILTER_REJECT;
        return node.nodeValue && node.nodeValue.includes(needle)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      },
    });
    const targets: Text[] = [];
    let n: Node | null;
    while ((n = walker.nextNode())) targets.push(n as Text);

    for (const textNode of targets) {
      const value = textNode.nodeValue ?? "";
      re.lastIndex = 0;
      if (!re.test(value)) continue;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(value))) {
        if (m.index > last) frag.appendChild(document.createTextNode(value.slice(last, m.index)));
        const mark = document.createElement("mark");
        mark.className = `lm-hl${h.color === "rouge" ? " rouge" : ""}`;
        mark.dataset.hl = h.id;
        mark.textContent = m[0];
        frag.appendChild(mark);
        last = m.index + m[0].length;
        if (m[0].length === 0) re.lastIndex++;
      }
      if (last < value.length) frag.appendChild(document.createTextNode(value.slice(last)));
      textNode.parentNode?.replaceChild(frag, textNode);
    }
  }
}

/** Get the current text selection if it sits within `root`, else "". */
export function getSelectionWithin(root: HTMLElement): { text: string; rect: DOMRect | null } {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return { text: "", rect: null };
  const range = sel.getRangeAt(0);
  if (!root.contains(range.commonAncestorContainer)) return { text: "", rect: null };
  const text = sel.toString().trim();
  if (text.length < 2) return { text: "", rect: null };
  const rect = range.getBoundingClientRect();
  return { text, rect };
}
