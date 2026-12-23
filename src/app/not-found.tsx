import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-bold">We can&apos;t find that page</h1>
      <p className="mt-2 mb-6 text-muted-foreground">It may have moved, or the listing was removed.</p>
      <Link href="/discover" className={buttonVariants()}>Browse products</Link>
    </div>
  );
}
