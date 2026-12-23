import type { NextRequest } from "next/server";
import { hasNeed } from "@/lib/match";
import { matchReport } from "@/lib/match-report";
import { parseNeed } from "@/lib/need";
import { API_HEADERS } from "@/lib/public-api";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const need = parseNeed({ ...Object.fromEntries(params), safeguards: params.getAll("safeguards") });
  if (!hasNeed(need)) return Response.json({ error: "Say what you need: need, budget, platform, works_with, region, pay, currency or safeguards." }, { status: 400, headers: { "access-control-allow-origin": "*" } });
  return Response.json(await matchReport(need), { headers: API_HEADERS });
}
