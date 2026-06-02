import { NextRequest, NextResponse } from "next/server";

import { getLeagues, hasApiFootballConfig, searchWorldCupLeagues } from "@/lib/apiFootball";
import type { ApiFootballDebugResponse, LeagueCandidate } from "@/lib/apiFootballTypes";

function extractCoverageFlags(input: unknown, prefix?: string): string[] {
  if (!input || typeof input !== "object") {
    return [];
  }

  return Object.entries(input).flatMap(([key, value]) => {
    const nextKey = prefix ? `${prefix}_${key}` : key;

    if (typeof value === "boolean") {
      return value ? [nextKey] : [];
    }

    if (value && typeof value === "object") {
      return extractCoverageFlags(value, nextKey);
    }

    return [];
  });
}

function normalizeLeagueCandidates(candidates: Awaited<ReturnType<typeof searchWorldCupLeagues>>): LeagueCandidate[] {
  return candidates.map((candidate) => ({
    id: candidate.league.id,
    name: candidate.league.name,
    country: candidate.country.name,
    type: candidate.league.type,
    seasons: candidate.seasons.map((season) => season.year).sort((left, right) => right - left),
    coverageFlags: Array.from(new Set(candidate.seasons.flatMap((season) => extractCoverageFlags(season.coverage ?? {})))),
  }));
}

function filterWorldCupCandidates(candidates: LeagueCandidate[]) {
  const terms = ["world cup", "fifa world cup", "world cup 2026"];
  return candidates.filter((candidate) =>
    terms.some((term) => candidate.name.toLowerCase().includes(term)),
  );
}

export async function GET(request: NextRequest) {
  const configured = hasApiFootballConfig();
  const search = request.nextUrl.searchParams.get("search")?.trim();

  if (!configured) {
    return NextResponse.json<ApiFootballDebugResponse>({
      source: "fallback",
      configured: false,
      requestStatus: "error",
      error: "Missing API_FOOTBALL_KEY",
      candidates: [],
    });
  }

  try {
    const candidates = search
      ? normalizeLeagueCandidates(await getLeagues(search))
      : filterWorldCupCandidates(normalizeLeagueCandidates(await searchWorldCupLeagues()));

    if (!candidates.length) {
      return NextResponse.json<ApiFootballDebugResponse>({
        source: "api-football",
        configured: true,
        requestStatus: "empty",
        candidates: [],
      });
    }

    return NextResponse.json<ApiFootballDebugResponse>({
      source: "api-football",
      configured: true,
      requestStatus: "success",
      candidates,
    });
  } catch (error) {
    return NextResponse.json<ApiFootballDebugResponse>({
      source: "fallback",
      configured: true,
      requestStatus: "error",
      error: error instanceof Error ? error.message : "API-Football leagues request failed",
      candidates: [],
    });
  }
}
