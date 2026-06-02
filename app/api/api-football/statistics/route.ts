import { NextRequest, NextResponse } from "next/server";

import { getFixtureStatistics } from "@/lib/apiFootball";

export async function GET(request: NextRequest) {
  const fixture = request.nextUrl.searchParams.get("fixture");

  if (!fixture) {
    return NextResponse.json({
      source: "fallback" as const,
      data: [],
    });
  }

  try {
    const statistics = await getFixtureStatistics(Number(fixture));
    return NextResponse.json({
      source: "api-football" as const,
      data: statistics,
    });
  } catch {
    return NextResponse.json({
      source: "fallback" as const,
      data: [],
    });
  }
}
