import type { Metadata } from "next";
import { ProductForm } from "@/components/product-form";
import { requireViewer } from "@/lib/auth";
import { isoDay } from "@/lib/periods";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const metadata: Metadata = { title: "Submit a product", description: "Launch your product and keep it discoverable." };

export default async function Submit() {
  await requireViewer("/submit");
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold">Submit a product</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Free, with nothing to pay for later. Start with the address of your website. <a href="/how-it-works#makers" className="font-medium text-foreground underline underline-offset-2">What we accept</a></p>
      <ProductForm categories={await getCategories()} today={isoDay(new Date())} />
    </div>
  );
}
