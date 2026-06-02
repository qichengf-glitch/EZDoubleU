import { NextRequest, NextResponse } from "next/server";

import {
  getStandingsByLeagueSeason,
  hasApiFootballConfig,
  searchWorldCupLeagues,
} from "@/lib/apiFootball";
import { normalizeStandings } from "@/lib/dataNormalizers";
import { fallbackWorldCupGroups } from "@/lib/fallbackData";

const WORLD_CUP_LEAGUE_ID = 1;
const WORLD_CUP_2026_SEASON = 2026;

function pickWorldCupLeagueSeason(candidates: Awaited<ReturnType<typeof searchWorldCupLeagues>>) {
  const sortedCandidates = [...candidates].sort((left, right) => {
    const leftHas2026 = left.seasons.some((season) => season.year === 2026) ? 1 : 0;
    const rightHas2026 = right.seasons.some((season) => season.year === 2026) ? 1 : 0;

    if (leftHas2026 !== rightHas2026) {
      return rightHas2026 - leftHas2026;
    }

    const leftNameScore = left.league.name.includes("2026") ? 1 : 0;
    const rightNameScore = right.league.name.includes("2026") ? 1 : 0;

    return rightNameScore - leftNameScore;
  });

  const selectedLeague = sortedCandidates[0];

  if (!selectedLeague) {
    return null;
  }

  const season =
    selectedLeague.seasons.find((entry) => entry.year === 2026)?.year ??
    selectedLeague.seasons.find((entry) => entry.current)?.year ??
    [...selectedLeague.seasons].sort((left, right) => right.year - left.year)[0]?.year;

  if (!season) {
    return null;
  }

  return {
    league: selectedLeague.league.id,
    season,
  };
}

async function loadWorldCupStandings() {
  try {
    const standings = await getStandingsByLeagueSeason(WORLD_CUP_LEAGUE_ID, WORLD_CUP_2026_SEASON);
    if (standings?.league?.standings?.length) {
      return standings;
    }
  } catch {
    // Fall through to league discovery.
  }

  const selection = pickWorldCupLeagueSeason(await searchWorldCupLeagues());
  if (!selection) {
    return null;
  }

  return getStandingsByLeagueSeason(selection.league, selection.season);
}

export async function GET(request: NextRequest) {
  const league = request.nextUrl.searchParams.get("league");
  const season = request.nextUrl.searchParams.get("season");

  if (!hasApiFootballConfig()) {
    return NextResponse.json({
      source: "fallback" as const,
      error: "Missing API_FOOTBALL_KEY. Add it to .env.local and restart the dev server.",
      data: fallbackWorldCupGroups,
    });
  }

  try {
    const standings =
      league && season
        ? await getStandingsByLeagueSeason(Number(league), Number(season))
        : await loadWorldCupStandings();

    if (!standings?.league?.standings?.length) {
      return NextResponse.json({
        source: "fallback" as const,
        error: "API-Football did not return World Cup standings yet. Showing official group composition.",
        data: fallbackWorldCupGroups,
      });
    }

    return NextResponse.json({
      source: "api-football" as const,
      data: normalizeStandings(standings),
    });
  } catch (error) {
    return NextResponse.json({
      source: "fallback" as const,
      error: error instanceof Error ? error.message : "API-Football standings request failed",
      data: fallbackWorldCupGroups,
    });
  }
}
