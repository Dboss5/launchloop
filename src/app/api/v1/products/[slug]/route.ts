import { productReport } from "@/lib/product-report";
import { API_HEADERS } from "@/lib/public-api";

export async function GET(_request: Request, { params }: RouteContext<"/api/v1/products/[slug]">) {
  const report = await productReport((await params).slug);
  return report
    ? Response.json(report, { headers: API_HEADERS })
    : Response.json({ error: "No live product has that slug." }, { status: 404, headers: { "access-control-allow-origin": "*" } });
}
