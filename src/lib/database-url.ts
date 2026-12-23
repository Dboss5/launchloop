type Env = Record<string, string | undefined>;

/**
 * Finds the database connection. DATABASE_URL and DIRECT_URL win. The POSTGRES_* names
 * are what Vercel's Supabase integration adds, usually to every environment, so previews
 * ignore them: a pull request must not write to production data.
 */
export function databaseUrls(env: Env = process.env): { pooled?: string; direct?: string } {
  const managed = env.VERCEL_ENV !== "preview";
  const pooled = env.DATABASE_URL || (managed && (env.POSTGRES_PRISMA_URL || env.POSTGRES_URL)) || undefined;
  if (!pooled) return {};
  // Never pair a hand-set DATABASE_URL with another database's direct connection.
  const direct = env.DIRECT_URL || (!env.DATABASE_URL && env.POSTGRES_URL_NON_POOLING) || pooled;
  return { pooled: withEncryption(pooled), direct: withEncryption(direct) };
}

/** Supabase connections are encrypted even when the copied address doesn't ask for it. */
function withEncryption(value: string) {
  const url = new URL(value);
  if (/\.supabase\.(com|co)$/.test(url.hostname) && !url.searchParams.has("sslmode")) {
    url.searchParams.set("sslmode", "require");
  }
  return url.toString();
}

/**
 * node-postgres reads sslmode=require as "verify against public authorities", which rejects
 * Supabase's own certificate authority. This flag restores the standard Postgres meaning.
 */
export function forNodePostgres(value: string) {
  const url = new URL(value);
  if (url.searchParams.get("sslmode") === "require") url.searchParams.set("uselibpqcompat", "true");
  return url.toString();
}
