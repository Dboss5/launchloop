/**
 * Reads the few things a listing needs from untrusted HTML. A single forward scan with
 * indexOf: no DOM, no recursion and no backtracking, so hostile markup stays cheap.
 */

export type PageMetadata = {
  title: string;
  siteName: string;
  description: string;
  image: string | null;
  icon: string | null;
  text: string;
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (match, code: string) => {
    if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? match;
    const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
  });
}

const clean = (text: string) => decodeEntities(text).replace(/\s+/g, " ").trim();

function attributes(tag: string) {
  const out: Record<string, string> = {};
  // The lookbehind stops a long run of letters being rescanned from every position.
  for (const m of tag.matchAll(/(?<![a-z0-9:-])([a-z][a-z0-9:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
    out[m[1].toLowerCase()] ??= decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return out;
}

const SKIP = new Set(["script", "style", "noscript", "svg", "template", "iframe"]);

export function readMetadata(html: string, pageUrl: string, maxText = 12_000): PageMetadata {
  // ASCII only: toLowerCase() can change the length of some characters and shift every index.
  const lower = html.replace(/[A-Z]+/g, (c) => c.toLowerCase());
  const meta = new Map<string, string>();
  const icons: { href: string; score: number }[] = [];
  const text: string[] = [];
  let textLength = 0;
  let title = "";
  let i = 0;

  while (i < html.length) {
    const open = html.indexOf("<", i);
    const end = open === -1 ? html.length : open;
    if (end > i && textLength < maxText) {
      const piece = clean(html.slice(i, Math.min(end, i + 4_000)));
      if (piece) {
        text.push(piece);
        textLength += piece.length;
      }
    }
    if (open === -1) break;

    if (lower.startsWith("<!--", open)) {
      const close = html.indexOf("-->", open + 4);
      if (close === -1) break;
      i = close + 3;
      continue;
    }
    const close = html.indexOf(">", open + 1);
    if (close === -1) break;
    const tag = html.slice(open + 1, Math.min(close, open + 4_000));
    const name = /^[a-z0-9]+/i.exec(tag)?.[0].toLowerCase() ?? "";
    i = close + 1;

    if (name === "meta") {
      const a = attributes(tag);
      const key = (a.property ?? a.name ?? "").toLowerCase();
      if (key && a.content && !meta.has(key)) meta.set(key, clean(a.content));
    } else if (name === "link") {
      const a = attributes(tag);
      const rel = (a.rel ?? "").toLowerCase();
      if (a.href && rel.includes("icon") && !rel.includes("mask")) {
        icons.push({ href: a.href, score: rel.includes("apple") ? 1_000 : parseInt(a.sizes ?? "0", 10) || 0 });
      }
    } else if (name === "title" || SKIP.has(name)) {
      if (tag.endsWith("/")) continue;
      const finish = lower.indexOf(`</${name}`, i);
      if (finish === -1) break;
      if (name === "title" && !title) title = clean(html.slice(i, Math.min(finish, i + 500)));
      i = finish;
    }
  }

  const httpsUrl = (href: string | undefined) => {
    try {
      const url = new URL(href ?? "", pageUrl);
      return href && url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  };
  icons.sort((a, b) => b.score - a.score);

  return {
    title: meta.get("og:title") || title || meta.get("twitter:title") || "",
    siteName: meta.get("og:site_name") || meta.get("application-name") || "",
    description: meta.get("og:description") || meta.get("description") || meta.get("twitter:description") || "",
    image: httpsUrl(meta.get("og:image") || meta.get("twitter:image")),
    icon: httpsUrl(icons[0]?.href),
    text: text.join(" ").slice(0, maxText),
  };
}
