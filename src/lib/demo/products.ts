import type { PricingModel, UpdateKind } from "@/generated/prisma/enums";

/** Every product, person, review and figure here is invented. Links go to example.com. */

export const MAKERS = [
  ["demo-maker", "Demo Maker", "demo-maker", "Trying out LaunchLoop"],
  ["u-ines", "Ines Okafor", "ines", "Building calm tools for small support teams"],
  ["u-tomasz", "Tomasz Reyl", "tomasz", "Developer tools, mostly at night"],
  ["u-priya", "Priya Venn", "priya", "Designer turned founder"],
  ["u-marcus", "Marcus Odell", "marcus", "Finance ops, now in software"],
  ["u-lena", "Lena Fjord", "lena", "Teaching with small, sharp software"],
  ["u-kofi", "Kofi Brandt", "kofi", "Data person. Shipping in public since March"],
] as const;

type Update = [kind: UpdateKind, daysAgo: number, title: string, body: string];
type Review = [rating: number, body: string];
type Talk = { by?: "maker"; body: string; replies?: Talk[] };

export type DemoProduct = {
  slug: string; name: string; tagline: string; description: string;
  owner: string; color: string; mock: "board" | "editor" | "chart" | "chat";
  pricing: PricingModel; price?: number;
  platforms: string[]; categories: string[]; useCases: string[]; audiences: string[]; alternatives: string[];
  /** Hours since launch. */
  age: number; upcomingDays?: number; closedDaysAgo?: number; votes: number; clicks: number; mrr?: number;
  updates: Update[]; reviews: Review[]; talk: Talk[];
};

export const PRODUCTS: DemoProduct[] = [
  {
    slug: "snagfox", name: "Snagfox", tagline: "Turn a failing CI run into a one-paragraph explanation",
    description: "Snagfox reads the logs of a failed CI run and tells you which change broke it, in one paragraph with a link to the line.\n\nIt works with GitHub Actions and GitLab, posts to the pull request, and stays quiet when the failure is a flaky test it has seen before.",
    owner: "u-tomasz", color: "#E4572E", mock: "editor", pricing: "FREEMIUM", price: 19, platforms: ["Web", "CLI"],
    categories: ["developer-tools", "ai"], useCases: ["CI debugging", "Flaky test tracking", "Pull request review"], audiences: ["Backend teams", "Platform engineers", "Open source maintainers"], alternatives: ["Tracewick"],
    age: 0.75, votes: 64, clicks: 48,
    updates: [["CHANGELOG", 0.02, "GitLab support is live", "You can now connect GitLab projects. Self-managed instances need version 16 or later."]],
    reviews: [[5, "Pointed it at our worst repo, a monorepo with a 40 minute pipeline. It named the right commit on nine of the ten failures I checked, and the tenth was a real infrastructure outage that nobody could have pinned on a commit."], [4, "Good explanations. I'd like to mute it per workflow rather than for the whole repo."]],
    talk: [{ body: "How does it decide that a test is flaky rather than broken?", replies: [{ by: "maker", body: "It looks for the same test passing on a retry of the same commit. Two of those in 30 days and we label it flaky.", replies: [{ body: "That's a sensible rule. Is the 30 days configurable?", replies: [{ by: "maker", body: "Not yet, but it's a small change. I'll add it this week." }] }] }] }, { body: "Congrats on the launch! Does the CLI work without sending logs to your servers?" }],
  },
  {
    slug: "cuebarn", name: "Cuebarn", tagline: "Rehearse a talk and see exactly where you lose the room",
    description: "Record a run-through of your talk and Cuebarn marks the spots where pace, filler words or slide density will cost you attention.\n\nEach note comes with a timestamp and a suggested cut, so a second rehearsal takes minutes.",
    owner: "u-lena", color: "#7B5EA7", mock: "chart", pricing: "SUBSCRIPTION", price: 12, platforms: ["Web", "macOS"],
    categories: ["education", "productivity"], useCases: ["Conference talks", "Sales demos", "Lecture prep"], audiences: ["Speakers", "Teachers", "Sales engineers"], alternatives: [],
    age: 0.75, votes: 51, clicks: 33, updates: [],
    reviews: [[5, "I cut four minutes from a twenty minute talk after one pass. The slide density note stung, but it was right, and the audience questions were noticeably better than last time."]],
    talk: [{ body: "Does it handle talks in languages other than English?", replies: [{ by: "maker", body: "German and Spanish today. French is in testing." }] }],
  },
  {
    slug: "invoxel", name: "Invoxel", tagline: "Invoices that chase themselves, politely",
    description: "Invoxel sends your invoices and follows up on the late ones, in your tone and on your schedule.\n\nIt pauses as soon as a client replies, and drafts an answer for you to approve.",
    owner: "u-marcus", color: "#10805E", mock: "board", pricing: "SUBSCRIPTION", price: 15, platforms: ["Web"],
    categories: ["finance"], useCases: ["Late payment reminders", "Freelance billing", "Cash flow tracking"], audiences: ["Freelancers", "Small agencies"], alternatives: ["Ledgerlark"],
    age: 0.75, votes: 38, clicks: 29, updates: [], reviews: [],
    talk: [{ body: "The pause when a client replies is the feature I didn't know I needed. Does it notice replies sent to a different address?" }],
  },
  {
    slug: "fernloop", name: "Fernloop", tagline: "A weekly review that writes its own first draft",
    description: "Fernloop collects what you finished across your calendar, tasks and commits, and drafts your weekly review. You edit, it remembers what you changed.",
    owner: "u-priya", color: "#3D7EA6", mock: "editor", pricing: "FREE", platforms: ["Web", "iOS"],
    categories: ["productivity", "ai"], useCases: ["Weekly reviews", "Status updates"], audiences: ["Team leads", "Solo founders"], alternatives: ["Standupple"],
    age: 0.75, votes: 22, clicks: 17, updates: [], reviews: [], talk: [],
  },
  {
    slug: "patchwren", name: "Patchwren", tagline: "Dependency updates, grouped by what could actually break",
    description: "Patchwren reads the changelogs of your outdated packages, checks which changed APIs you call, and opens one pull request per level of risk.\n\nSafe updates merge themselves. Risky ones arrive with the affected lines listed.",
    owner: "u-tomasz", color: "#2F6F4E", mock: "editor", pricing: "OPEN_SOURCE", platforms: ["CLI", "API"],
    categories: ["developer-tools"], useCases: ["Dependency upgrades", "Security patches"], audiences: ["Maintainers", "Backend teams"], alternatives: ["Snagfox"],
    age: 27, votes: 143, clicks: 120,
    updates: [["CHANGELOG", 0.6, "Python support", "Reads pyproject.toml and requirements files. Risk levels work the same way as for JavaScript."], ["MILESTONE", 1, "First 500 repositories", "Five hundred repositories now run Patchwren weekly. Thank you to everyone who filed an issue."]],
    reviews: [[5, "We had 61 outdated packages. Patchwren merged 48 on its own and gave us three pull requests for the rest, each with the lines that would be affected. That used to be a lost afternoon every month."], [5, "The risk levels match what I would have chosen by hand, which is the highest praise I have."]],
    talk: [{ body: "What happens when a package doesn't publish a changelog?", replies: [{ by: "maker", body: "It compares the published type definitions instead, and marks the update one level riskier." }] }],
  },
  {
    slug: "mailorchard", name: "Mailorchard", tagline: "See which emails your customers would actually miss",
    description: "Mailorchard scores every automated email you send by what happens when it's held back, so you can retire the ones nobody needs.",
    owner: "u-kofi", color: "#C98A1B", mock: "chart", pricing: "SUBSCRIPTION", price: 39, platforms: ["Web", "API"],
    categories: ["marketing", "analytics"], useCases: ["Email audits", "Holdout testing"], audiences: ["Lifecycle marketers", "Product teams"], alternatives: ["Pollenbase"],
    age: 30, votes: 97, clicks: 71, mrr: 214000, updates: [["MILESTONE", 0.9, "$2k in monthly revenue", "Two months after the first paying customer. The holdout report is what people pay for."]],
    reviews: [[4, "We turned off 11 of our 34 automated emails and saw no change in retention. Setup took an afternoon because our event names were a mess, which isn't Mailorchard's fault."]], talk: [],
  },
  {
    slug: "gridhollow", name: "Gridhollow", tagline: "Spreadsheets that explain their own formulas",
    description: "Open any spreadsheet and Gridhollow writes a plain-language note for each formula, flags the ones that disagree with their neighbors, and keeps the notes current.",
    owner: "u-marcus", color: "#1F8A70", mock: "board", pricing: "FREEMIUM", price: 8, platforms: ["Web", "Browser extension"],
    categories: ["finance", "productivity"], useCases: ["Model reviews", "Spreadsheet handovers"], audiences: ["Finance teams", "Consultants"], alternatives: [],
    age: 75, votes: 118, clicks: 88, updates: [["CHANGELOG", 1.5, "Notes in the margin", "Notes now sit beside the sheet instead of inside cells, so exports stay clean."]],
    reviews: [[5, "Inherited a 14-tab model from someone who had left. Gridhollow found two formulas that skipped a row. Either of them would have ended up in the board deck."]], talk: [{ body: "Is there a way to keep the file on my own machine?" }],
  },
  {
    slug: "standupple", name: "Standupple", tagline: "Async standups that fit in a single message",
    description: "Everyone answers in their own time zone. Standupple posts one digest, with blockers first and nothing else.",
    owner: "u-ines", color: "#D1495B", mock: "chat", pricing: "FREEMIUM", price: 4, platforms: ["Web", "iOS", "Android"],
    categories: ["productivity"], useCases: ["Daily standups", "Remote team updates"], audiences: ["Remote teams", "Engineering managers"], alternatives: ["Fernloop"],
    age: 120, votes: 156, clicks: 140, mrr: 480000,
    updates: [["CHANGELOG", 2, "Blockers now come first", "The digest opens with anything marked as blocked. Everything else follows in the order it arrived."], ["MILESTONE", 9, "100 teams", "One hundred teams use Standupple every weekday."]],
    reviews: [[5, "Replaced a 25 minute call across four time zones. The digest is short enough that people read it, which wasn't true of the last three tools we tried."], [3, "Does the job. The mobile app logs me out about once a week, and I'd like that fixed."]],
    talk: [{ body: "Can people skip a day without a reminder?", replies: [{ by: "maker", body: "Yes. Set yourself away and it leaves you out of the digest too." }] }],
  },
  {
    slug: "tracewick", name: "Tracewick", tagline: "Follow one slow request through every service it touched",
    description: "Tracewick gives you a single readable timeline for one request, across services, queues and databases, with the slowest step named at the top.",
    owner: "u-kofi", color: "#4F46E5", mock: "chart", pricing: "SUBSCRIPTION", price: 49, platforms: ["Web", "API"],
    categories: ["developer-tools", "analytics"], useCases: ["Performance debugging", "Incident review"], audiences: ["Platform engineers", "On-call teams"], alternatives: ["Snagfox"],
    age: 18 * 24, votes: 231, clicks: 260, mrr: 1260000,
    updates: [["CHANGELOG", 1, "Compare two requests", "Pick a fast request and a slow one, and see the first step where they part ways."], ["CHANGELOG", 8, "OpenTelemetry import", "Send traces from any OpenTelemetry collector."], ["MILESTONE", 15, "$10k in monthly revenue", "Eleven months from first commit."]],
    reviews: [[5, "Found a lock we had been blaming on the network for a quarter. Comparing a fast request with a slow one is the feature I show everybody first."], [5, "The timeline is readable by people who don't do this every day, and that changed how our incident reviews go."], [4, "Excellent for request traffic. Batch jobs are still awkward to follow."]],
    talk: [{ body: "How long do you keep traces?", replies: [{ by: "maker", body: "30 days on every plan. You can pin a trace to keep it for good." }] }],
  },
  {
    slug: "pollenbase", name: "Pollenbase", tagline: "One inbox for every piece of customer feedback",
    description: "Pollenbase gathers feedback from support, reviews and sales calls, groups the duplicates, and tells you who to write to when you ship the fix.",
    owner: "u-ines", color: "#B5651D", mock: "chat", pricing: "SUBSCRIPTION", price: 29, platforms: ["Web"],
    categories: ["customer-support", "analytics"], useCases: ["Feedback triage", "Closing the loop"], audiences: ["Product managers", "Support leads"], alternatives: ["Mailorchard"],
    age: 24 * 24, votes: 204, clicks: 190, mrr: 890000,
    updates: [["CHANGELOG", 4, "Reply to everyone who asked", "Mark a request as shipped and send one personal note to each person who asked for it."]],
    reviews: [[5, "The grouping is good enough that I stopped checking it. Writing back to 60 people who asked for the same thing took ten minutes, and nine of them upgraded."], [4, "Great once it's connected. The call importer needs better speaker labels."]], talk: [],
  },
  {
    slug: "quillfern", name: "Quillfern", tagline: "A design system your writers can use too",
    description: "Quillfern keeps interface copy next to the components it belongs to, with a history of who changed which words and why.",
    owner: "u-priya", color: "#DA552F", mock: "editor", pricing: "FREEMIUM", price: 10, platforms: ["Web", "macOS", "Windows"],
    categories: ["design"], useCases: ["Interface copy", "Localization prep"], audiences: ["Product designers", "UX writers"], alternatives: [],
    age: 40 * 24, votes: 187, clicks: 150,
    updates: [["CHANGELOG", 6, "Side-by-side languages", "See the longest translation next to the original, inside the real component."]],
    reviews: [[5, "Our writer edits the real strings now, instead of filing a ticket for each one. Reviews that used to take days are finished the same morning."]], talk: [{ body: "Does it work with an existing Figma library?" }],
  },
  {
    slug: "briskmoor", name: "Briskmoor", tagline: "Internal tools from a sentence and a database",
    description: "Describe the screen you need and Briskmoor builds it on top of your database, with permissions and an audit log included.",
    owner: "u-kofi", color: "#33658A", mock: "board", pricing: "FREEMIUM", price: 25, platforms: ["Web"],
    categories: ["no-code", "ai"], useCases: ["Admin panels", "Back office tools"], audiences: ["Operations teams", "Startups"], alternatives: [],
    age: 52 * 24, votes: 168, clicks: 132,
    updates: [["CHANGELOG", 20, "Read-only mode", "Share a tool with people who should look but not touch."]],
    reviews: [[4, "We replaced three spreadsheets and a shared login. Complicated screens still take a few attempts to describe well."]], talk: [],
  },
  {
    slug: "lumenpost", name: "Lumenpost", tagline: "Newsletters that check their own links before they go out",
    description: "Lumenpost tested every link, image and unsubscribe address in a newsletter before sending, and held it back if something was broken.",
    owner: "u-lena", color: "#6C757D", mock: "editor", pricing: "SUBSCRIPTION", price: 18, platforms: ["Web"],
    categories: ["marketing"], useCases: ["Newsletters", "Link checking"], audiences: ["Newsletter writers", "Marketers"], alternatives: ["Mailorchard"],
    age: 420 * 24, closedDaysAgo: 12, votes: 74, clicks: 60,
    updates: [["MILESTONE", 12, "Closing Lumenpost", "We're shutting down. Exports work until the end of next month, and yearly plans have been refunded."]],
    reviews: [[4, "It caught two dead links in the first month. I'd have liked scheduling by time zone."]], talk: [],
  },
  {
    slug: "harborlight", name: "Harborlight", tagline: "A status page your support team can write to in plain words",
    description: "Harborlight turns a short note from your support team into a clear status update, and tells the customers who are affected.",
    owner: "u-ines", color: "#0E7C86", mock: "board", pricing: "FREEMIUM", price: 14, platforms: ["Web"],
    categories: ["customer-support"], useCases: ["Status pages", "Incident updates"], audiences: ["Support leads", "On-call teams"], alternatives: ["Tracewick"],
    age: 0, upcomingDays: 6, votes: 0, clicks: 0, updates: [], reviews: [], talk: [],
  },
];

export const REVIEWER_NAMES = ["Ada Lindqvist", "Ben Achterberg", "Carmen Duarte", "Dev Malhotra", "Elif Aksoy", "Femi Adewale", "Greta Solheim", "Hugo Marchetti", "Isla Pemberton", "Jonas Weidner", "Keiko Aramaki", "Luca Ferrante"];
