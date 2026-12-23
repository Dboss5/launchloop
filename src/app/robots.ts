import type { MetadataRoute } from "next";
import { absoluteUrl, isDemo } from "@/lib/config";

/** AI crawlers are welcome here on purpose. Demo copies stay out of every index. */
export default function robots(): MetadataRoute.Robots {
  if (isDemo) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: ["/", "/api/v1/"], disallow: ["/api/", "/settings", "/signin", "/submit"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
