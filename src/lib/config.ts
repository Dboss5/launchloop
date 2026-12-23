import { databaseUrls } from "./database-url";

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  name: "LaunchLoop",
  tagline: "Launch once. Stay discoverable.",
  description:
    "Launch your product to a community of makers, keep it visible as you ship, and make it easy for AI assistants to recommend.",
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
