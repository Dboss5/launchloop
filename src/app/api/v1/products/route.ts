import type { NextRequest } from "next/server";
import { absoluteUrl } from "@/lib/config";
import { parseFilters } from "@/lib/filters";
import { API_HEADERS, publicProduct } from "@/lib/public-api";
import { searchProducts } from "@/lib/queries";

const int = (value: string | null, fallback: number, max: number) => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isNaN(n) ? fallback : Math.min(max, Math.max(0, n));
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const limit = Math.max(1, int(params.get("limit"), 20, 100));
  const offset = int(params.get("offset"), 0, 100_000);
  const { items, total } = await searchProducts({ ...parseFilters(Object.fromEntries(params)), take: limit, skip: offset });

  const following = new URLSearchParams(params);
  following.set("offset", String(offset + limit));
  return Response.json(
    { total, limit, offset, next: offset + limit < total ? absoluteUrl(`/api/v1/products?${following}`) : null, products: items.map(publicProduct) },
    { headers: API_HEADERS },
  );
}
