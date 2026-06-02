import { NextRequest, NextResponse } from "next/server";

import { getFixtureLineups } from "@/lib/apiFootball";
import { getFallbackMatchById } from "@/lib/fallbackData";

export async function GET(request: NextRequest) {
  const fixture = request.nextUrl.searchParams.get("fixture");

  if (!fixture) {
    return NextResponse.json({
      source: "fallback" as const,
      data: [],
    });
  }

  try {
    const lineups = await getFixtureLineups(Number(fixture));
    return NextResponse.json({
      source: "api-football" as const,
      data: lineups,
    });
  } catch {
    return NextResponse.json({
      source: "fallback" as const,
      data: getFallbackMatchById(fixture)?.players ?? [],
    });
  }
}
