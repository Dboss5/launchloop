import { recordVisit } from "@/lib/visits";

export async function POST(request: Request, { params }: RouteContext<"/api/products/[slug]/view">) {
  return recordVisit(request, (await params).slug, "view");
}
