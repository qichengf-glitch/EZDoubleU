import "server-only";

import type {
  ApiFootballEvent,
  ApiFootballFixture,
  ApiFootballLeague,
  ApiFootballLineup,
  ApiFootballOdds,
  ApiFootballPrediction,
  ApiFootballResponse,
  ApiFootballStanding,
  ApiFootballTeamStatistics,
} from "@/lib/apiFootballTypes";

const API_FOOTBALL_BASE_URL =
  process.env.API_FOOTBALL_BASE_URL || "https://v3.football.api-sports.io";

const API_FOOTBALL_KEY = process.env.API_FOOTBALL_KEY;

export function hasApiFootballConfig() {
  return Boolean(API_FOOTBALL_KEY);
}

export function getApiFootballBaseUrl() {
  return API_FOOTBALL_BASE_URL;
}

export async function apiFootballFetch<T>(
  endpoint: string,
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  if (!API_FOOTBALL_KEY) {
    throw new Error("Missing API_FOOTBALL_KEY");
  }

  const url = new URL(`${API_FOOTBALL_BASE_URL}${endpoint}`);

  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url.toString(), {
    headers: {
      "x-apisports-key": API_FOOTBALL_KEY,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`API-Football request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function getLeagues(search?: string) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballLeague>>("/leagues", {
    search,
  });

  return result.response;
}

export async function searchWorldCupLeagues() {
  // TODO: Confirm API-Football World Cup 2026 league ID and season.
  const terms = ["World Cup", "FIFA World Cup", "World Cup 2026"];
  const results = await Promise.all(terms.map((term) => getLeagues(term)));

  const deduped = new Map<number, ApiFootballLeague>();

  results.flat().forEach((league) => {
    deduped.set(league.league.id, league);
  });

  return Array.from(deduped.values());
}

export async function searchFriendlyLeagues() {
  const terms = ["Friendly", "Friendlies", "International Friendly"];
  const results = await Promise.all(terms.map((term) => getLeagues(term)));

  const deduped = new Map<number, ApiFootballLeague>();

  results.flat().forEach((league) => {
    deduped.set(league.league.id, league);
  });

  return Array.from(deduped.values());
}

export async function getFixturesByLeagueSeason(league: number, season: number) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballFixture>>("/fixtures", {
    league,
    season,
  });

  return result.response;
}

export async function getFixturesByDate(date: string) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballFixture>>("/fixtures", {
    date,
  });

  return result.response;
}

export async function getFixtureById(id: number) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballFixture>>("/fixtures", {
    id,
  });

  return result.response[0];
}

export async function getFixtureEvents(fixture: number) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballEvent>>("/fixtures/events", {
    fixture,
  });

  return result.response;
}

export async function getFixtureLineups(fixture: number) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballLineup>>("/fixtures/lineups", {
    fixture,
  });

  return result.response;
}

export async function getFixtureStatistics(fixture: number) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballTeamStatistics>>(
    "/fixtures/statistics",
    {
      fixture,
    },
  );

  return result.response;
}

export async function getPredictionsByFixture(fixture: number) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballPrediction>>("/predictions", {
    fixture,
  });

  return result.response[0];
}

export async function getOddsByFixture(fixture: number) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballOdds>>("/odds", {
    fixture,
  });

  return result.response[0];
}

export async function getPlayerStatsByTeamSeason(team: number, season: number) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await apiFootballFetch<ApiFootballResponse<any>>("/players", {
    team,
    season,
    page: 1,
  });
  return result;
}

export async function getStandingsByLeagueSeason(league: number, season: number) {
  const result = await apiFootballFetch<ApiFootballResponse<ApiFootballStanding>>("/standings", {
    league,
    season,
  });

  return result.response[0];
}

// TODO: Add The Odds API for multi-sportsbook odds aggregation.
// TODO: Add X sentiment pipeline.
// TODO: Add Supabase database connection.
// TODO: Add Python model API for advanced Poisson and player goal/assist engine.
// TODO: Add OpenAI explanation generation.
