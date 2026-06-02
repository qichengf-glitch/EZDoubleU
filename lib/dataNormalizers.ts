import type {
  ApiFootballEvent,
  ApiFootballFixture,
  ApiFootballLineup,
  ApiFootballOdds,
  ApiFootballPrediction,
  ApiFootballStanding,
  ApiFootballTeamStatistics,
} from "@/lib/apiFootballTypes";
import {
  getCountryByName,
  getFifaCodeByCountryName,
  getFlagByCountryNameOrCode,
} from "@/lib/countryMapping";
import type { ExpectedGoalsResult } from "@/lib/expectedGoals";
import { normalizeProbabilities } from "@/lib/modelUtils";
import type { PlayerImpactResult } from "@/lib/playerImpactModel";
import type { ScoreProbability } from "@/lib/poissonModel";
import type { FinalPredictionBundle } from "@/lib/predictionSources";

export type AppProbability = {
  homeWin: number;
  draw: number;
  awayWin: number;
};

export type AppTeam = {
  id: number | string;
  name: string;
  country?: string;
  code?: string;
  flagEmoji?: string;
  logo?: string;
};

export type AppPlayerImpact = PlayerImpactResult;

export type AppPlayerProfile = AppPlayerImpact & {
  country: string;
  club: string;
  age: number;
  injuryStatus: string;
  goalsLastSeason: number;
  assistsLastSeason: number;
  minutesLastSeason: number;
  recentNews: string[];
};

export type AppLineupPlayer = {
  id: number | string;
  name: string;
  number?: number;
  position?: string;
  grid?: string;
  onMinute?: number;
  offMinute?: number;
};

export type AppLineupTeam = {
  team: AppTeam;
  formation?: string;
  coach?: string;
  starters: AppLineupPlayer[];
  substitutes: AppLineupPlayer[];
};

export type AppMatchEvent = {
  minute: number;
  extraMinute?: number;
  type:
    | "kickoff"
    | "goal"
    | "penalty_goal"
    | "penalty_missed"
    | "yellow_card"
    | "second_yellow_red"
    | "red_card"
    | "substitution"
    | "var"
    | "other";
  team: string;
  player?: string;
  relatedPlayer?: string;
  detail?: string;
  description: string;
};

export type AppMatch = {
  id: number | string;
  homeTeam: AppTeam;
  awayTeam: AppTeam;
  kickoffTime: string;
  venue?: string;
  stage?: string;
  status: "scheduled" | "live" | "finished";
  minute?: number;
  homeScore?: number;
  awayScore?: number;
  probabilities?: AppProbability;
  apiProbabilities?: AppProbability;
  marketProbabilities?: AppProbability;
  modelProbabilities?: AppProbability;
  predictionBundle?: FinalPredictionBundle;
  expectedGoals?: ExpectedGoalsResult | { home: number; away: number };
  topScores?: {
    score: string;
    probability: number;
  }[];
  totalGoals?: {
    over05: number;
    over15: number;
    over25: number;
    over35: number;
  };
  events?: AppMatchEvent[];
  players?: AppPlayerImpact[];
  lineups?: AppLineupTeam[];
};

export type AppStandingEntry = {
  rank: number;
  team: AppTeam;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form?: string;
};

export type AppGroupStanding = {
  group: string;
  teams: AppStandingEntry[];
};

export function normalizeFixtureStatus(short?: string): AppMatch["status"] {
  const liveStatuses = new Set(["1H", "2H", "HT", "ET", "BT", "P", "SUSP", "INT", "LIVE"]);
  const finishedStatuses = new Set(["FT", "AET", "PEN"]);

  if (!short || short === "NS" || short === "TBD") {
    return "scheduled";
  }

  if (liveStatuses.has(short)) {
    return "live";
  }

  if (finishedStatuses.has(short)) {
    return "finished";
  }

  return "scheduled";
}

function normalizeEventType(event: ApiFootballEvent): AppMatchEvent["type"] {
  if (event.type === "Goal" && event.detail?.includes("Missed Penalty")) {
    return "penalty_missed";
  }

  if (event.type === "Goal" && event.detail?.includes("Penalty")) {
    return "penalty_goal";
  }

  if (event.type === "Goal") {
    return "goal";
  }

  if (event.type === "Card" && event.detail?.includes("Second Yellow")) {
    return "second_yellow_red";
  }

  if (event.type === "Card" && event.detail?.includes("Yellow")) {
    return "yellow_card";
  }

  if (event.type === "Card" && event.detail?.includes("Red")) {
    return "red_card";
  }

  if (event.type === "subst") {
    return "substitution";
  }

  if (event.type === "Var") {
    return "var";
  }

  return "other";
}


function normalizeTeam(input: ApiFootballFixture["teams"]["home"] | ApiFootballFixture["teams"]["away"]): AppTeam {
  const normalizedName = input.name?.trim() || input.country?.trim() || input.code?.trim() || "Unknown";
  const normalizedCountry = input.country?.trim() || normalizedName;
  const countryMatch = getCountryByName(normalizedName) ?? getCountryByName(normalizedCountry);
  const normalizedCode = input.code?.trim() || countryMatch?.fifaCode || getFifaCodeByCountryName(normalizedCountry);

  return {
    id: input.id,
    name: normalizedName,
    country: normalizedCountry,
    code: normalizedCode,
    flagEmoji: countryMatch?.flagEmoji ?? getFlagByCountryNameOrCode(normalizedName, normalizedCode),
    logo: input.logo,
  };
}




function normalizeLineups(
  lineups: ApiFootballLineup[] = [],
  events: AppMatchEvent[] = [],
): AppLineupTeam[] {
  return lineups.map((lineup) => {
    const starters: AppLineupPlayer[] = (lineup.startXI ?? []).map((entry, index) => ({
      id: entry.player.id ?? `${lineup.team.id}-starter-${index}`,
      name: entry.player.name ?? "Unknown Player",
      number: entry.player.number,
      position: entry.player.pos,
      grid: entry.player.grid,
    }));

    const substitutes: AppLineupPlayer[] = (lineup.substitutes ?? []).map((entry, index) => ({
      id: entry.player.id ?? `${lineup.team.id}-sub-${index}`,
      name: entry.player.name ?? "Unknown Player",
      number: entry.player.number,
      position: entry.player.pos,
      grid: entry.player.grid,
    }));

    const teamEvents = events.filter(
      (event) => event.type === "substitution" && event.team.trim().toLowerCase() === lineup.team.name.trim().toLowerCase(),
    );

    teamEvents.forEach((event) => {
      const minute = event.minute + (event.extraMinute ?? 0);

      if (event.player) {
        const playerOff = starters.find((player) => player.name === event.player)
          ?? substitutes.find((player) => player.name === event.player);
        if (playerOff && playerOff.offMinute === undefined) {
          playerOff.offMinute = minute;
        }
      }

      if (event.relatedPlayer) {
        const playerOn = substitutes.find((player) => player.name === event.relatedPlayer)
          ?? starters.find((player) => player.name === event.relatedPlayer);
        if (playerOn && playerOn.onMinute === undefined) {
          playerOn.onMinute = minute;
        }
      }
    });

    return {
      team: {
        id: lineup.team.id,
        name: lineup.team.name,
        country: lineup.team.name,
        flagEmoji: getFlagByCountryNameOrCode(lineup.team.name),
        logo: lineup.team.logo,
      },
      formation: lineup.formation,
      coach: lineup.coach?.name,
      starters,
      substitutes,
    };
  });
}


export function normalizeFixtureEvents(events: ApiFootballEvent[] = []): AppMatchEvent[] {
  const seen = new Set<string>();

  return events
    .map((event) => {
      const type = normalizeEventType(event);
      const player = event.player?.name;
      const relatedPlayer = event.assist?.name;

      let description = event.detail ?? event.comments ?? event.type;

      if (type === "substitution") {
        description = player && relatedPlayer ? `${player} off → ${relatedPlayer} on` : "Substitution";
      } else if (type === "penalty_goal") {
        description = "Penalty scored";
      } else if (type === "penalty_missed") {
        description = "Penalty missed";
      } else if (type === "second_yellow_red") {
        description = "Second yellow → red card";
      } else if (type === "yellow_card") {
        description = "Yellow card";
      } else if (type === "red_card") {
        description = "Red card";
      } else if (type === "goal") {
        description = event.detail?.includes("Own Goal") ? "Own goal" : "Goal";
      }

      return {
        minute: event.time.elapsed,
        extraMinute: event.time.extra ?? undefined,
        type,
        team: event.team.name,
        player,
        relatedPlayer,
        detail: event.detail,
        description,
      };
    })
    .filter((event) => {
      const key = [
        event.minute,
        event.extraMinute ?? "",
        event.type,
        event.team,
        event.player ?? "",
        event.relatedPlayer ?? "",
        event.detail ?? "",
        event.description,
      ].join("|");

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
    .sort((left, right) => {
      const leftMinute = left.minute + (left.extraMinute ?? 0);
      const rightMinute = right.minute + (right.extraMinute ?? 0);
      return leftMinute - rightMinute;
    });
}

export function normalizeFixture(fixture: ApiFootballFixture): AppMatch {
  return {
    id: fixture.fixture.id,
    homeTeam: normalizeTeam(fixture.teams.home),
    awayTeam: normalizeTeam(fixture.teams.away),
    kickoffTime: fixture.fixture.date,
    venue: fixture.fixture.venue?.name ?? fixture.fixture.venue?.city,
    stage: fixture.league.round ?? fixture.league.name,
    status: normalizeFixtureStatus(fixture.fixture.status.short),
    minute: fixture.fixture.status.elapsed ?? undefined,
    homeScore: fixture.goals.home ?? undefined,
    awayScore: fixture.goals.away ?? undefined,
  };
}

export function normalizeMatchDetail(input: {
  fixture: ApiFootballFixture;
  events?: ApiFootballEvent[];
  lineups?: ApiFootballLineup[];
  statistics?: ApiFootballTeamStatistics[];
  prediction?: ApiFootballPrediction;
  odds?: ApiFootballOdds;
  predictionBundle?: FinalPredictionBundle;
  expectedGoals?: ExpectedGoalsResult;
  scoreProbabilities?: ScoreProbability[];
  totalGoals?: { over05: number; over15: number; over25: number; over35: number };
  playerImpact?: PlayerImpactResult[];
}): AppMatch {
  const baseMatch = normalizeFixture(input.fixture);
  const normalizedEvents = normalizeFixtureEvents(input.events);

  // Legacy compat: derive simple AppProbability from bundle or old path
  const bundle = input.predictionBundle;
  const probabilities = bundle?.finalProbability
    ? normalizeProbabilities({
        homeWin: bundle.finalProbability.homeWin,
        draw: bundle.finalProbability.draw,
        awayWin: bundle.finalProbability.awayWin,
      })
    : undefined;

  const apiProbabilities = bundle?.sportsApiPrediction?.probability
    ? normalizeProbabilities({
        homeWin: bundle.sportsApiPrediction.probability.homeWin,
        draw: bundle.sportsApiPrediction.probability.draw,
        awayWin: bundle.sportsApiPrediction.probability.awayWin,
      })
    : undefined;

  const marketProbabilities = bundle?.marketConsensus?.probability
    ? normalizeProbabilities({
        homeWin: bundle.marketConsensus.probability.homeWin,
        draw: bundle.marketConsensus.probability.draw,
        awayWin: bundle.marketConsensus.probability.awayWin,
      })
    : undefined;

  const modelProbabilities = bundle?.poissonModel?.probability
    ? normalizeProbabilities({
        homeWin: bundle.poissonModel.probability.homeWin,
        draw: bundle.poissonModel.probability.draw,
        awayWin: bundle.poissonModel.probability.awayWin,
      })
    : undefined;

  return {
    ...baseMatch,
    probabilities,
    apiProbabilities,
    marketProbabilities,
    modelProbabilities,
    predictionBundle: bundle,
    expectedGoals: input.expectedGoals,
    topScores: (input.scoreProbabilities ?? []).slice(0, 9).map((entry) => ({
      score: entry.score,
      probability: entry.probability,
    })),
    totalGoals: input.totalGoals,
    events: normalizedEvents,
    players: input.playerImpact ?? [],
    lineups: normalizeLineups(input.lineups, normalizedEvents),
  };
}

export function normalizeStandings(standing: ApiFootballStanding): AppGroupStanding[] {
  return (standing.league.standings ?? [])
    .map((groupEntries) => {
      const groupLabel = groupEntries[0]?.group?.trim() || "Group";

      return {
        group: groupLabel,
        teams: groupEntries.map((entry) => {
          const countryMatch = getCountryByName(entry.team.name);

          return {
            rank: entry.rank,
            team: {
              id: entry.team.id,
              name: entry.team.name,
              country: entry.team.name,
              code: countryMatch?.fifaCode ?? getFifaCodeByCountryName(entry.team.name),
              flagEmoji: countryMatch?.flagEmoji ?? getFlagByCountryNameOrCode(entry.team.name),
              logo: entry.team.logo,
            },
            played: entry.all.played,
            won: entry.all.win,
            drawn: entry.all.draw,
            lost: entry.all.lose,
            goalsFor: entry.all.goals.for,
            goalsAgainst: entry.all.goals.against,
            goalDifference: entry.goalsDiff,
            points: entry.points,
            form: entry.form,
          };
        }),
      };
    })
    .sort((left, right) => left.group.localeCompare(right.group));
}
