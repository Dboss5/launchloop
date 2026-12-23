# LaunchLoop

Live: https://launchloop-jade.vercel.app (demo data until a database is connected)

A software directory whose listings can be checked. Websites and prices are visited daily, closed products are marked, every score explains itself, and nobody can pay to rank.

- **Find a match** turns a buyer's requirements into at most three products, with a reason for each requirement. A maker's silence shows as "not known".
- **What we checked** shows dated results on each listing: website, price, owner and last confirmation.
- **Price history, corrections and closures** stay public. Closed products keep their page and point to alternatives.
- **Waiting to be seen** gives recent launches with the fewest views a place on the home page.
- **Upcoming, Following and Results** let people follow a launch, hear about price changes, and let makers see what a listing brought them.

The public rules are at `/how-it-works`. Update that page, and its list of changes, whenever a rule changes.

Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Prisma, PostgreSQL and Auth.js.

## Run it

You need Node.js 24.

```bash
npm install
cp .env.example .env.local   # then set AUTH_SECRET
npm run dev
```

Open http://localhost:3000. Without `DATABASE_URL` the app starts in **demo mode**: an in-memory Postgres with fictional products and a one-click demo sign-in. Changes disappear on restart, and demo sites tell search engines and AI crawlers to stay away.

## Use a real database

1. Connect a PostgreSQL database, either way:
   - **Supabase through Vercel:** add the Supabase integration to the project. The app reads the `POSTGRES_*` variables it creates. Previews ignore them and stay on demo data.
   - **Any other host, or by hand:** set `DATABASE_URL` for Production. With Supabase, use the pooled string there and the direct one in `DIRECT_URL`.
2. Redeploy. Production builds create the tables and categories. Elsewhere, run `npm run db:deploy`.
3. Create OAuth apps and set their keys:

| Provider | Where | Callback URL |
| --- | --- | --- |
| GitHub | Settings, Developer settings, OAuth Apps | `<site>/api/auth/callback/github` |
| Google | Cloud Console, Credentials | `<site>/api/auth/callback/google` |

`npm run db:seed -- --demo` fills an empty database with the demo products. Prisma commands read variables from the shell, so export them first or run `set -a; source .env.local; set +a`.

## Deploy to Vercel

Import the GitHub repository in Vercel. Pushes to `main` go to production, and every pull request gets a preview.

| Variable | Needed for |
| --- | --- |
| `AUTH_SECRET` | Always. `openssl rand -base64 32` |
| `DATABASE_URL`, `DIRECT_URL` | Real data instead of demo mode |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub sign-in |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google sign-in |
| `NEXT_PUBLIC_SITE_URL` | A custom domain |
| `ANTHROPIC_API_KEY` | AI auto-fill. Without it, auto-fill copies the page's own metadata |
| `CRON_SECRET` | The daily job in `vercel.json`: site and price checks, review ageing and scores |
| `ADMIN_EMAILS` | People who can hide listings. Their own products are labelled as from the team |

Redeploy after changing variables. Production builds apply pending migrations. Preview builds never do, so set `DATABASE_URL` for **Production only**, or give previews their own database.

## How ranking works

**Launch boards** (day, week, month, in UTC) rank by upvotes, plus 0.5 for each upvote from the last 3 hours.

**Visibility score** (0 to 100) never closes. Each activity fades by half every 30 days:

| Activity | Weight |
| --- | --- |
| Upvote | 1 |
| Comment by someone other than the maker, one per person per day | 3 |
| Review | 1.5 per star |
| Maker update, one per day | 8 |
| Website visit, one per visitor per day | 0.4 |

The weights are in `src/lib/scoring.ts`, and the query is in `src/lib/ranking.ts`. Point rules are in `src/lib/points.ts`.

**Verified MRR** adds up a maker's active Stripe subscriptions, before discounts, using a restricted read-only key. The key is used once and never stored.

**Reviews** count for 365 days. Reviews written in exchange for something stay visible and never count.

## Daily checks

`src/lib/checks.ts` visits listings that haven't been checked for 20 hours, longest wait first, for up to 220 seconds a run. A site is marked as not answering after three failed days in a row. If the directory grows past what one run can visit, checks spread over several days, so run the job more often or raise the limits.

## For AI assistants

| Address | What it is |
| --- | --- |
| `/api/mcp` | MCP server (Streamable HTTP, read only) |
| `/api/v1/products`, `/api/v1/products/{slug}` | JSON API |
| `/api/v1/match` | Up to three products for a set of needs, with reasons |
| `/feed.json` | JSON Feed of the newest launches |
| `/llms.txt` | Plain-text guide for language models |

Product pages include schema.org `SoftwareApplication` data.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
