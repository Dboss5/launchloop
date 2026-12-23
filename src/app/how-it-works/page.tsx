import type { Metadata } from "next";
import Link from "next/link";
import { STALE_DAYS } from "@/lib/buying-facts";
import { site } from "@/lib/config";
import { HALF_LIFE_DAYS, REVIEW_WINDOW_DAYS, VELOCITY_WEIGHT, VELOCITY_WINDOW_HOURS, WEIGHTS } from "@/lib/scoring";

export const metadata: Metadata = {
  title: "How it works",
  description: "What we check, how ranking works, how reviews count and what we accept. Every rule is public.",
  alternates: { canonical: "/how-it-works" },
};

/** Add a line whenever a rule on this page changes. */
const CHANGES = [["December 23, 2026", "First public version of these rules."]] as const;

const WEIGHT_ROWS = [
  ["Upvote", WEIGHTS.vote],
  ["Visit to the website", WEIGHTS.click],
  ["Comment, once per person a day, not from the maker", WEIGHTS.comment],
  ["Review, for each star", WEIGHTS.reviewStar],
  ["Update from the maker, once a day", WEIGHTS.update],
] as const;

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-2xl space-y-12">
      <header>
        <h1 className="text-3xl font-bold">How {site.name} works</h1>
        <p className="mt-3 text-lg text-pretty">Nobody can pay to rank higher, get reviewed or be recommended. There are no paid listings, and we don&apos;t sell buyers&apos; details to vendors.</p>
      </header>

      <Section id="checks" title="What we check">
        <p>Once a day we visit each listed website. Each result is shown on the listing with its date.</p>
        <ul>
          <li><b>The website works.</b> One failed visit changes nothing. After three failed days in a row, the listing says so and leaves the rankings until the site is back.</li>
          <li><b>The price matches.</b> We look for the listed price on the maker&apos;s pricing page. If we see other prices, we say it may have changed. If we can&apos;t read the page, we say that instead of guessing.</li>
          <li><b>The owner listed it.</b> Makers can prove it by adding a private code to their site.</li>
          <li><b>The details are current.</b> A listing the maker hasn&apos;t confirmed for {STALE_DAYS} days is marked as possibly out of date.</li>
        </ul>
        <p>These checks don&apos;t say a product is good, safe or legal. Answers about data, security and payments come from the maker, and we don&apos;t test them.</p>
      </Section>

      <Section id="ranking" title="How ranking works">
        <p><b>Launch boards</b> count upvotes during the day, week or month, plus {VELOCITY_WEIGHT} for each upvote in the last {VELOCITY_WINDOW_HOURS} hours. Ties go to whoever launched first.</p>
        <p><b>The visibility score</b> adds up what people do, and everything counts half as much after {HALF_LIFE_DAYS} days. A curve then turns the sum into a number from 0 to 100.</p>
        <table>
          <tbody>
            {WEIGHT_ROWS.map(([label, weight]) => <tr key={label} className="border-b last:border-0"><th scope="row" className="py-2 pr-4 text-left font-normal">{label}</th><td className="py-2 text-right font-semibold tabular-nums">{weight}</td></tr>)}
          </tbody>
        </table>
        <p>Each listing shows how its own score breaks down. Products from the people who run {site.name} follow the same rules and carry a label.</p>
        <p><b>Waiting to be seen</b> on the home page shows recent launches with the fewest views, so makers without an audience get seen too.</p>
      </Section>

      <Section id="matching" title="How matching works">
        <p><Link href="/find">Find a match</Link> compares your requirements with each listing. Products that miss a requirement drop out. Next come those with the fewest unanswered questions, then the closest wording. Activity only breaks a tie.</p>
        <p>If a maker hasn&apos;t answered something, you see &ldquo;not known&rdquo; and not a guess.</p>
      </Section>

      <Section id="reviews" title="How reviews count">
        <ul>
          <li>Makers can&apos;t review their own products, or remove a review. They can reply.</li>
          <li>Each review says whether the person pays, uses it for free or tried it. That&apos;s their own word.</li>
          <li>Reviews written in exchange for something stay visible with a label, and don&apos;t count.</li>
          <li>Ratings count the last {REVIEW_WINDOW_DAYS} days. Older reviews stay readable.</li>
        </ul>
      </Section>

      <Section id="corrections" title="Corrections and closed products">
        <p>Anyone signed in can report a mistake. The report stays on the page with the maker&apos;s answer, whatever the answer is.</p>
        <p>When a product shuts down, its page stays, says when it closed and points to alternatives that still work.</p>
      </Section>

      <Section id="makers" title="What we accept">
        <ul>
          <li>Software people can use or sign up for today, at an address you control.</li>
          <li>One listing per product, described truthfully.</li>
          <li>No malware, scams, adult content, or tools made to deceive or harm people.</li>
        </ul>
        <p>Listings go live straight away. If we hide one, the maker sees the reason on the listing and can ask for another look there. We never charge for that.</p>
      </Section>

      <Section id="changes" title="Changes to these rules">
        <ul>{CHANGES.map(([date, text]) => <li key={date}><b>{date}.</b> {text}</li>)}</ul>
      </Section>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3 text-pretty [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2 [&_table]:w-full [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
      <h2 id={id} className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
