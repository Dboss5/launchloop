import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme";
import { Toaster } from "@/components/ui/sonner";
import { getViewer } from "@/lib/auth";
import { isDemo, site } from "@/lib/config";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website" },
  twitter: { card: "summary_large_image" },
  alternates: { types: { "application/feed+json": "/feed.json" } },
  // Demo listings are fictional, so keep them out of search and AI indexes.
  ...(isDemo && { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#1E293B" },
  ],
};

const FOOTER = [
  ["/leaderboard", "Leaderboard"],
  ["/discover", "Discover"],
  ["/updates", "Build in public"],
  ["/developers", "API and MCP"],
  ["/llms.txt", "llms.txt"],
] as const;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const viewer = isDemo ? await getViewer() : null;
  return (
    <html lang="en" suppressHydrationWarning className={jakarta.variable}>
      <body className="flex min-h-dvh flex-col antialiased">
        <ThemeProvider>
          <a href="#main" className="sr-only z-50 rounded-lg bg-card px-4 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2">Skip to content</a>
          {isDemo && (
            <p className="bg-tech px-4 py-2 text-center text-sm text-white">
              Demo mode. Products, people and numbers are fictional, and changes can disappear at any time.{" "}
              {!viewer && <Link href="/signin" className="font-semibold underline underline-offset-2">Sign in as the demo maker</Link>}
            </p>
          )}
          <SiteHeader />
          <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
          <footer className="border-t">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-8 text-sm text-muted-foreground">
              <p className="mr-auto">{site.name}. {site.tagline}</p>
              {FOOTER.map(([href, label]) => (
                <a key={href} href={href} className="hover:text-foreground">{label}</a>
              ))}
            </div>
          </footer>
          <Toaster position="bottom-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
