/**
 * Tiny allow-list sanitiser used ONLY for previewing HTML that came from the API (which already sanitises on the server).
 * Anything not in the allow-list is unwrapped/removed; only safe URL schemes survive.
 */
const ALLOWED_TAGS = new Set(["p", "br", "h2", "h3", "h4", "ul", "ol", "li", "strong", "b", "em", "i", "u", "a", "blockquote", "img", "table", "thead", "tbody", "tr", "th", "td", "hr", "figure", "figcaption", "code", "pre", "span"]);
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math", "form", "input", "button", "textarea", "select", "link", "meta", "base"]);
const ALLOWED_ATTRS: Record<string, string[]> = { a: ["href", "title", "target", "rel"], img: ["src", "alt", "width", "height", "title"], th: ["colspan", "rowspan"], td: ["colspan", "rowspan"] };

function safeUrl(value: string, kind: "link" | "image"): boolean {
  const v = value.trim();
  if (v.startsWith("/") && !v.startsWith("//")) return true;
  try {
    const u = new URL(v);
    return kind === "image" ? u.protocol === "https:" || u.protocol === "http:" : ["http:", "https:", "mailto:", "tel:"].includes(u.protocol);
  } catch { return false; }
}

function clean(node: Node, doc: Document): void {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) { child.parentNode?.removeChild(child); continue; }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;
    const el = child as Element;
    const tag = el.tagName.toLowerCase();
    if (DROP_WITH_CONTENT.has(tag)) { el.remove(); continue; }
    clean(el, doc);
    if (!ALLOWED_TAGS.has(tag)) {
      while (el.firstChild) el.parentNode?.insertBefore(el.firstChild, el);
      el.remove();
      continue;
    }
    const allowed = ALLOWED_ATTRS[tag] ?? [];
    for (const attr of Array.from(el.attributes)) {
      if (!allowed.includes(attr.name.toLowerCase())) el.removeAttribute(attr.name);
    }
    if (tag === "a") {
      const href = el.getAttribute("href");
      if (href && !safeUrl(href, "link")) el.removeAttribute("href");
      el.setAttribute("rel", "noopener noreferrer nofollow");
      if (el.hasAttribute("target")) el.setAttribute("target", "_blank");
    }
    if (tag === "img") {
      const src = el.getAttribute("src");
      if (!src || !safeUrl(src, "image")) el.remove();
    }
  }
}

export function sanitizeHtml(html: string | null | undefined): string {
  if (!html || typeof DOMParser === "undefined") return "";
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  clean(doc.body, doc);
  return doc.body.innerHTML;
}
