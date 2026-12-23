export function slugify(text: string) {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-$/, "");
}

/** First free slug: "name", then "name-2", "name-3"… */
export async function uniqueSlug(text: string, taken: (slug: string) => Promise<boolean>, fallback = "item") {
  const base = slugify(text) || fallback;
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await taken(slug))) return slug;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}
