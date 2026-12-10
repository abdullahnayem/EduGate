/**
 * Tiny allow-list HTML sanitizer for API-provided rich text. The API already sanitises content;
 * this is defence in depth and is the only path from API HTML to dangerouslySetInnerHTML.
 */
const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "s", "sub", "sup", "small", "mark",
  "ul", "ol", "li", "blockquote", "hr", "code", "pre",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "a", "img",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col",
  "div", "span", "figure", "figcaption",
]);
const VOID_TAGS = new Set(["br", "hr", "img", "col"]);
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi;
const COMMENTS = /<!--[\s\S]*?-->/g;
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^<>]*?)?)\s*(\/?)>/g;
const ATTR = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`=]+)))?/g;

function escapeAttr(v: string): string {
  return v.replace(/&(?!(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function decodeEntities(v: string): string {
  return v
    .replace(/&#x([0-9a-f]+);?/gi, (_, h: string) => String.fromCodePoint(Number.parseInt(h, 16)))
    .replace(/&#(\d+);?/g, (_, d: string) => String.fromCodePoint(Number.parseInt(d, 10)))
    .replace(/&colon;/gi, ":")
    .replace(/&amp;/gi, "&");
}

function safeUrl(raw: string, kind: "href" | "src"): string | null {
  const v = decodeEntities(raw).replace(/[\u0000- \u007f-\u009f]+/g, "").trim();
  if (!v) return null;
  if (v.startsWith("#") || v.startsWith("/") || v.startsWith("./") || v.startsWith("../")) return v.startsWith("//") ? null : raw.trim();
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(v);
  if (!m) return raw.trim(); // relative reference
  const scheme = (m[1] ?? "").toLowerCase();
  if (scheme === "http" || scheme === "https") return raw.trim();
  if (kind === "href" && (scheme === "mailto" || scheme === "tel")) return raw.trim();
  return null;
}

export function sanitizeHtml(html: string, opts: { demoteHeadings?: number } = {}): string {
  const demote = opts.demoteHeadings ?? 0;
  const cleaned = html.replace(DROP_WITH_CONTENT, "").replace(COMMENTS, "");
  let out = "";
  let last = 0;
  const openStack: string[] = [];

  const pushText = (t: string) => {
    out += t.replace(/</g, "&lt;");
  };

  for (const m of cleaned.matchAll(TAG)) {
    const idx = m.index ?? 0;
    pushText(cleaned.slice(last, idx));
    last = idx + m[0].length;

    const closing = m[1] === "/";
    let tag = (m[2] ?? "").toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) continue;

    const heading = /^h([1-6])$/.exec(tag);
    if (heading && demote > 0) tag = `h${Math.min(6, Number(heading[1]) + demote)}`;

    if (closing) {
      if (VOID_TAGS.has(tag)) continue;
      const i = openStack.lastIndexOf(tag);
      if (i === -1) continue;
      // close any unclosed inner tags to keep the markup well nested
      while (openStack.length > i) out += `</${openStack.pop()}>`;
      continue;
    }

    const attrs: string[] = [];
    let isExternal = false;
    let hasHref = false;
    const attrSrc = m[3] ?? "";
    for (const a of attrSrc.matchAll(ATTR)) {
      const name = (a[1] ?? "").toLowerCase();
      const value = a[2] ?? a[3] ?? a[4] ?? "";
      if (tag === "a" && name === "href") {
        const u = safeUrl(value, "href");
        if (u) {
          attrs.push(`href="${escapeAttr(u)}"`);
          hasHref = true;
          isExternal = /^(https?:)?\/\//i.test(decodeEntities(u).trim());
        }
      } else if (tag === "img" && name === "src") {
        const u = safeUrl(value, "src");
        if (u) attrs.push(`src="${escapeAttr(u)}"`);
      } else if (tag === "img" && (name === "alt" || name === "title")) {
        attrs.push(`${name}="${escapeAttr(value)}"`);
      } else if (tag === "img" && (name === "width" || name === "height") && /^\d{1,4}$/.test(value)) {
        attrs.push(`${name}="${value}"`);
      } else if ((tag === "td" || tag === "th") && (name === "colspan" || name === "rowspan") && /^\d{1,2}$/.test(value)) {
        attrs.push(`${name}="${value}"`);
      } else if (tag === "th" && name === "scope" && /^(row|col|rowgroup|colgroup)$/.test(value)) {
        attrs.push(`scope="${value}"`);
      } else if (tag === "ol" && name === "start" && /^\d{1,4}$/.test(value)) {
        attrs.push(`start="${value}"`);
      }
    }
    if (tag === "a") {
      if (!hasHref) {
        // anchors without a safe href become plain spans
        tag = "span";
      } else if (isExternal) {
        attrs.push('target="_blank"', 'rel="noopener noreferrer nofollow"');
      }
    }
    if (tag === "img") {
      if (!attrs.some((a) => a.startsWith("src="))) continue;
      attrs.push('loading="lazy"', 'decoding="async"');
    }
    out += `<${tag}${attrs.length ? ` ${attrs.join(" ")}` : ""}>`;
    if (!VOID_TAGS.has(tag)) openStack.push(tag);
  }
  pushText(cleaned.slice(last));
  while (openStack.length) out += `</${openStack.pop()}>`;
  return out;
}
