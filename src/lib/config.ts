import { databaseUrls } from "./database-url";

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  name: "LaunchLoop",
  tagline: "Software you can check.",
  description:
    "Find software with prices, claims and status checked against the maker's own site, ranked by public rules nobody can buy.",
  url: (
    process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000")
  ).replace(/\/$/, ""),
};

/** Without a database the app runs on an in-memory Postgres filled with fictional products. */
export const isDemo = !databaseUrls().pooled;

export const authProviders = {
  github: Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET),
  google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
};

export function absoluteUrl(path: string) {
  return `${site.url}${path}`;
}
