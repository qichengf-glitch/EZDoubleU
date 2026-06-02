import { NextRequest, NextResponse } from "next/server";

import { getFixtureEvents } from "@/lib/apiFootball";
import { normalizeFixtureEvents } from "@/lib/dataNormalizers";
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
    const events = await getFixtureEvents(Number(fixture));
    return NextResponse.json({
      source: "api-football" as const,
      data: normalizeFixtureEvents(events),
    });
  } catch {
    return NextResponse.json({
      source: "fallback" as const,
      data: getFallbackMatchById(fixture)?.events ?? [],
    });
  }
}
