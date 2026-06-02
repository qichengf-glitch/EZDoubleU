import { NextRequest, NextResponse } from "next/server";

import type { AppMatch } from "@/lib/dataNormalizers";
import {
  getFixturesByDate,
  getFixturesByLeagueSeason,
  hasApiFootballConfig,
  searchFriendlyLeagues,
  searchWorldCupLeagues,
} from "@/lib/apiFootball";
import { normalizeFixture } from "@/lib/dataNormalizers";
import { fallbackMatches } from "@/lib/fallbackData";

export const dynamic = "force-dynamic";

const WORLD_CUP_LEAGUE_ID = 1;
const WORLD_CUP_2026_SEASON = 2026;

function getFallbackData(competition: string | null, hasExplicitLeagueOrDate: boolean): AppMatch[] {
  if (competition === "friendlies") {
    return [];
  }

  if (competition === "world-cup" || !hasExplicitLeagueOrDate) {
    return fallbackMatches;
  }

  return [];
}

function normalizeFixtures(fixtures: Awaited<ReturnType<typeof getFixturesByLeagueSeason>>) {
  return fixtures
    .map((fixture) => {
      try {
        return normalizeFixture(fixture);
      } catch {
        return null;
      }
    })
    .filter((match): match is AppMatch => Boolean(match))
    .sort(
      (left, right) => new Date(left.kickoffTime).getTime() - new Date(right.kickoffTime).getTime(),
    );
}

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

function isSeniorInternationalFriendlyLeague(candidate: Awaited<ReturnType<typeof searchFriendlyLeagues>>[number]) {
  return candidate.league.name.trim().toLowerCase() === "friendlies" && candidate.country.name === "World";
}

function pickFriendlyLeagueSeasons(candidates: Awaited<ReturnType<typeof searchFriendlyLeagues>>) {
  return candidates
    .filter(isSeniorInternationalFriendlyLeague)
    .map((candidate) => {
      const season =
        candidate.seasons.find((entry) => entry.current)?.year ??
        [...candidate.seasons].sort((left, right) => right.year - left.year)[0]?.year;

      if (!season) {
        return null;
      }

      return {
        league: candidate.league.id,
        season,
      };
    })
    .filter((entry): entry is { league: number; season: number } => Boolean(entry));
}

function isSeniorNationalTeamName(name?: string) {
  return Boolean(
    name &&
      !/\b(women|woman|u17|u18|u19|u20|u21|u22|u23|olympic|futsal|beach|b team|reserves?|ii)\b/i.test(name),
  );
}

function isSeniorInternationalFriendlyFixture(
  fixture: Awaited<ReturnType<typeof getFixturesByLeagueSeason>>[number],
  friendlyLeagueIds: Set<number>,
) {
  return (
    friendlyLeagueIds.has(fixture.league.id) &&
    isSeniorNationalTeamName(fixture.teams.home.name) &&
    isSeniorNationalTeamName(fixture.teams.away.name)
  );
}

function shiftDate(base: Date, offsetDays: number) {
  const next = new Date(base);
  next.setDate(next.getDate() + offsetDays);
  return next.toISOString().slice(0, 10);
}

function isCurrentFriendlyWindow(fixtureDate: string) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 21);

  const kickoff = new Date(fixtureDate);
  return kickoff >= start && kickoff <= end;
}

async function loadDefaultFixtures() {
  try {
    const fixtures = await getFixturesByLeagueSeason(WORLD_CUP_LEAGUE_ID, WORLD_CUP_2026_SEASON);
    if (fixtures.length) {
      return fixtures;
    }
  } catch {
    // Fall through to league search / date fallback.
  }

  const worldCupSelection = pickWorldCupLeagueSeason(await searchWorldCupLeagues());
  if (worldCupSelection) {
    return getFixturesByLeagueSeason(worldCupSelection.league, worldCupSelection.season);
  }

  return getFixturesByDate(new Date().toISOString().slice(0, 10));
}

async function loadWorldCupFixtures() {
  try {
    const fixtures = await getFixturesByLeagueSeason(WORLD_CUP_LEAGUE_ID, WORLD_CUP_2026_SEASON);
    if (fixtures.length) {
      return fixtures;
    }
  } catch {
    // Fall through to discovery.
  }

  const worldCupSelection = pickWorldCupLeagueSeason(await searchWorldCupLeagues());
  if (!worldCupSelection) {
    return [];
  }

  return getFixturesByLeagueSeason(worldCupSelection.league, worldCupSelection.season);
}

async function loadFriendlyFixtures() {
  const leagues = await searchFriendlyLeagues();
  const leagueSeasons = pickFriendlyLeagueSeasons(leagues);
  const friendlyLeagueIds = new Set(
    leagues.filter(isSeniorInternationalFriendlyLeague).map((candidate) => candidate.league.id),
  );

  const seasonFixtureSets = leagueSeasons.length
    ? await Promise.all(
        leagueSeasons.map(({ league, season }) =>
          getFixturesByLeagueSeason(league, season).catch(() => []),
        ),
      )
    : [];

  const today = new Date();
  const dateWindow = [-7, -3, 0, 1, 2, 3, 7, 10, 14, 21].map((offset) => shiftDate(today, offset));
  const dateFixtureSets = await Promise.all(dateWindow.map((date) => getFixturesByDate(date).catch(() => [])));

  const deduped = new Map<number, (typeof seasonFixtureSets)[number][number]>();

  [...seasonFixtureSets.flat(), ...dateFixtureSets.flat()]
    .filter((fixture) => isSeniorInternationalFriendlyFixture(fixture, friendlyLeagueIds))
    .filter((fixture) => isCurrentFriendlyWindow(fixture.fixture.date))
    .forEach((fixture) => {
      deduped.set(fixture.fixture.id, fixture);
    });

  return Array.from(deduped.values());
}

export async function GET(request: NextRequest) {
  const league = request.nextUrl.searchParams.get("league");
  const season = request.nextUrl.searchParams.get("season");
  const date = request.nextUrl.searchParams.get("date");
  const competition = request.nextUrl.searchParams.get("competition");
  const hasExplicitLeagueOrDate = Boolean((league && season) || date);
  const hasExplicitQuery = Boolean(hasExplicitLeagueOrDate || competition);

  if (!hasApiFootballConfig()) {
    return NextResponse.json({
      source: "fallback" as const,
      error: "Missing API_FOOTBALL_KEY. Add it to .env.local and restart the dev server.",
      data: getFallbackData(competition, hasExplicitLeagueOrDate),
    });
  }

  try {
    const fixtures =
      league && season
        ? await getFixturesByLeagueSeason(Number(league), Number(season))
        : date
          ? await getFixturesByDate(date)
          : competition === "world-cup"
            ? await loadWorldCupFixtures()
            : competition === "friendlies"
              ? await loadFriendlyFixtures()
          : await loadDefaultFixtures();

    if (!fixtures.length) {
      const fallbackData = getFallbackData(competition, hasExplicitLeagueOrDate);

      return NextResponse.json({
        source: "fallback" as const,
        error:
          competition === "world-cup"
            ? "No live World Cup fixtures from API-Football right now. Showing demo schedule."
            : hasExplicitQuery
              ? "No API fixtures found for the requested league/season or date."
              : "No API fixtures found for World Cup 2026. Showing demo schedule.",
        data: fallbackData,
      });
    }

    const normalized = normalizeFixtures(fixtures);

    if (!normalized.length) {
      const fallbackData = await getFallbackData(competition, hasExplicitLeagueOrDate);

      return NextResponse.json({
        source: "fallback" as const,
        error: "API fixtures could not be normalized. Showing demo schedule.",
        data: fallbackData,
      });
    }

    return NextResponse.json({
      source: "api-football" as const,
      data: normalized,
    });
  } catch (error) {
    return NextResponse.json({
      source: "fallback" as const,
      error: error instanceof Error ? error.message : "API-Football fixtures request failed",
      data: getFallbackData(competition, hasExplicitLeagueOrDate),
    });
  }
}
