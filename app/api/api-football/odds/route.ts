import { NextRequest, NextResponse } from "next/server";

import { getOddsByFixture } from "@/lib/apiFootball";
import { getFallbackMatchById } from "@/lib/fallbackData";

export async function GET(request: NextRequest) {
  const fixture = request.nextUrl.searchParams.get("fixture");

  if (!fixture) {
    return NextResponse.json({
      source: "fallback" as const,
      data: null,
    });
  }

  try {
    const odds = await getOddsByFixture(Number(fixture));
    return NextResponse.json({
      source: "api-football" as const,
      data: odds,
    });
  } catch {
    return NextResponse.json({
      source: "fallback" as const,
      data: getFallbackMatchById(fixture)?.marketProbabilities ?? null,
    });
  }
}
