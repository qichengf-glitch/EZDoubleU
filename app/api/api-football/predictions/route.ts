import { NextRequest, NextResponse } from "next/server";

import { getPredictionsByFixture } from "@/lib/apiFootball";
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
    const prediction = await getPredictionsByFixture(Number(fixture));
    return NextResponse.json({
      source: "api-football" as const,
      data: prediction,
    });
  } catch {
    return NextResponse.json({
      source: "fallback" as const,
      data: getFallbackMatchById(fixture)?.apiProbabilities ?? null,
    });
  }
}
