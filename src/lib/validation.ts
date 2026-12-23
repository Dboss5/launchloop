import { z } from "zod";
import { PricingModel, ReviewBasis } from "@/generated/prisma/enums";
import { CORRECTABLE, CURRENCIES, DATA_REGIONS, LANGUAGES, PAYMENT_METHODS, SAFEGUARDS } from "./buying-facts";
import { PLATFORMS } from "./format";

const webUrl = z.url({ protocol: /^https?$/, message: "Enter a full address, starting with https://" }).max(500);
const secureUrl = z.url({ protocol: /^https$/, message: "Use an https:// address." }).max(1000);
const list = (max: number) =>
  z.array(z.string().trim().min(1).max(60)).max(max).transform((items) => [...new Set(items)]);

export const productInput = z.object({
  url: webUrl,
  name: z.string().trim().min(2, "Enter the product's name.").max(60),
  tagline: z.string().trim().min(10, "Write at least 10 characters.").max(80, "Keep it to 80 characters."),
  description: z.string().trim().min(40, "Write at least 40 characters.").max(3000),
  logoUrl: z.union([z.literal(""), secureUrl]).transform((v) => v || null),
  pricingModel: z.enum(PricingModel),
  startingPrice: z.number().min(0).max(100_000).nullable(),
  platforms: z.array(z.enum(PLATFORMS)).min(1, "Pick at least one platform."),
  categories: z.array(z.string()).min(1, "Pick at least one category.").max(3, "Pick up to 3 categories."),
  useCases: list(8),
  audiences: list(8),
  alternatives: list(8),
  media: z.array(secureUrl).max(8, "Add up to 8 images or videos."),
  pricingUrl: z.union([z.literal(""), webUrl]).transform((v) => v || null),
  integrations: list(20),
  paymentMethods: z.array(z.enum(PAYMENT_METHODS)),
  currencies: z.array(z.enum(CURRENCIES)),
  dataRegions: z.array(z.enum(DATA_REGIONS)),
  safeguards: z.array(z.enum(SAFEGUARDS)),
  languages: z.array(z.enum(LANGUAGES)),
  teaser: z.boolean(),
  launchAt: z.iso.date().nullable(),
});
export type ProductInput = z.input<typeof productInput>;

export const commentInput = z.object({
  productId: z.string(),
  parentId: z.string().nullable(),
  body: z.string().trim().min(2, "Write a little more.").max(2000),
});

export const reviewInput = z.object({
  productId: z.string(),
  rating: z.number().int().min(1, "Pick a star rating.").max(5),
  body: z.string().trim().min(20, "Write at least 20 characters.").max(3000),
  basis: z.enum(ReviewBasis, "Say how you used it."),
  incentivised: z.boolean(),
});

export const correctionInput = z.object({
  productId: z.string(),
  field: z.enum(CORRECTABLE, "Pick what's wrong."),
  suggestion: z.string().trim().min(5, "Say what it should be.").max(500),
  sourceUrl: z.union([z.literal(""), webUrl]).transform((v) => v || null),
});

export const answerInput = z
  .object({ id: z.string(), accept: z.boolean(), response: z.string().trim().max(500) })
  .refine((v) => v.accept || v.response.length >= 10, { path: ["response"], message: "Explain why, in at least 10 characters." });

export const reasonInput = z.string().trim().min(10, "Write at least 10 characters.").max(1000);

export const updateInput = z.object({
  productId: z.string(),
  kind: z.enum(["CHANGELOG", "MILESTONE"]),
  title: z.string().trim().min(4, "Write a longer title.").max(120),
  body: z.string().trim().min(10, "Write at least 10 characters.").max(3000),
});

export const profileInput = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(60),
  headline: z.string().trim().max(100),
  bio: z.string().trim().max(1000),
  website: z.union([z.literal(""), webUrl]),
});

export type FieldErrors = Record<string, string>;
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? "form")] ??= issue.message;
  return out;
}
