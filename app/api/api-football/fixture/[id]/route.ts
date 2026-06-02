import { NextResponse } from "next/server";

import {
  getFixtureById,
  getFixtureEvents,
  getFixtureLineups,
  getFixtureStatistics,
  getOddsByFixture,
  getPlayerStatsByTeamSeason,
  getPredictionsByFixture,
} from "@/lib/apiFootball";
import { normalizeMatchDetail } from "@/lib/dataNormalizers";
import { deriveExpectedGoals } from "@/lib/expectedGoals";
import { buildFinalPredictionBundle } from "@/lib/finalPredictionEngine";
import { getFallbackMatchById } from "@/lib/fallbackData";
import { buildMarketConsensus } from "@/lib/marketProbability";
import {
  buildPlayerImpactSignals,
  normalizeApiFootballPlayerStats,
  normalizeLineupsToPlayerLineupInfo,
} from "@/lib/playerImpactModel";
import { buildPoissonPrediction, calculateTotalGoalsProbabilities, generateScoreProbabilities } from "@/lib/poissonModel";
import { extractApiFootballPrediction } from "@/lib/sportsApiPrediction";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const numericId = Number(id);

  try {
    const fixture = await getFixtureById(numericId);

    if (!fixture) {
      throw new Error("Fixture not found");
    }

    const season = fixture.league?.season ?? new Date().getFullYear();
    const homeTeamId = fixture.teams.home.id;
    const awayTeamId = fixture.teams.away.id;

    const [events, lineups, statistics, prediction, odds, homePlayerStatsRaw, awayPlayerStatsRaw] =
      await Promise.all([
        getFixtureEvents(numericId).catch(() => []),
        getFixtureLineups(numericId).catch(() => []),
        getFixtureStatistics(numericId).catch(() => []),
        getPredictionsByFixture(numericId).catch(() => undefined),
        getOddsByFixture(numericId).catch(() => undefined),
        getPlayerStatsByTeamSeason(homeTeamId, season).catch(() => undefined),
        getPlayerStatsByTeamSeason(awayTeamId, season).catch(() => undefined),
      ]);

    // Build prediction layers
    const sportsApiPrediction = extractApiFootballPrediction(prediction);

    const expectedGoals = deriveExpectedGoals({
      fixtureStatistics: statistics,
      apiPrediction: prediction,
      odds,
    });

    const marketConsensus = buildMarketConsensus(odds);
    const poissonModel = buildPoissonPrediction(expectedGoals);
    const predictionBundle = buildFinalPredictionBundle({
      sportsApiPrediction,
      marketConsensus,
      poissonModel,
    });

    // Score and goals breakdown from Poisson
    const scoreProbabilities = generateScoreProbabilities(
      expectedGoals.home,
      expectedGoals.away,
      6,
    );
    const totalGoals = calculateTotalGoalsProbabilities(scoreProbabilities);

    // Player impact
    const homeStats = normalizeApiFootballPlayerStats(homePlayerStatsRaw);
    const awayStats = normalizeApiFootballPlayerStats(awayPlayerStatsRaw);
    const lineupPlayers = normalizeLineupsToPlayerLineupInfo(lineups);
    const playerImpact = buildPlayerImpactSignals({
      lineupPlayers,
      playerStats: [...homeStats, ...awayStats],
      homeTeamXg: expectedGoals.home,
      awayTeamXg: expectedGoals.away,
    });

    const matchData = normalizeMatchDetail({
      fixture,
      events,
      lineups,
      statistics,
      prediction,
      odds,
      predictionBundle,
      expectedGoals,
      scoreProbabilities: scoreProbabilities.slice(0, 9),
      totalGoals,
      playerImpact,
    });

    return NextResponse.json({
      source: "api-football" as const,
      data: matchData,
      debug: {
        fixtureId: numericId,
        eventsCount: events.length,
        lineupsCount: lineups.length,
        statisticsCount: statistics.length,
        predictionsAvailable: Boolean(prediction),
        oddsAvailable: Boolean(odds),
        playerStatsAvailable: homeStats.length > 0 || awayStats.length > 0,
        predictionBundle: {
          confidenceLabel: predictionBundle.confidenceLabel,
          warnings: predictionBundle.warnings,
          sportsApiStatus: sportsApiPrediction.status,
          marketStatus: marketConsensus.status,
          poissonStatus: poissonModel.status,
          xgSource: expectedGoals.source,
        },
      },
    });
  } catch {
    return NextResponse.json({
      source: "fallback" as const,
      data: getFallbackMatchById(id) ?? getFallbackMatchById(9001),
      debug: {
        fixtureId: numericId,
        eventsCount: 0,
        lineupsCount: 0,
        statisticsCount: 0,
        predictionsAvailable: false,
        oddsAvailable: false,
        playerStatsAvailable: false,
      },
    });
  }
}
