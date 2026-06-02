import type { ApiFootballOdds, ApiFootballPrediction, ApiFootballTeamStatistics } from "@/lib/apiFootballTypes";

export type ExpectedGoalsSource =
  | "api-xg"
  | "api-prediction-goals"
  | "statistics-estimate"
  | "odds-estimate"
  | "fallback";

export type ExpectedGoalsResult = {
  home: number;
  away: number;
  source: ExpectedGoalsSource;
  confidence: number;
  warnings: string[];
};

export function sanitizeExpectedGoal(value: unknown, fallback: number): { value: number; clamped: boolean } {
  const n = typeof value === "string" ? parseFloat(value) : Number(value);
  if (!Number.isFinite(n)) return { value: fallback, clamped: false };
  if (n < 0) return { value: fallback, clamped: true };
  if (n > 5) return { value: 5, clamped: true };
  const final = Math.max(0.05, Math.min(5, n));
  return { value: final, clamped: false };
}

function extractStatValue(stats: ApiFootballTeamStatistics | undefined, type: string): number {
  const raw = stats?.statistics.find((s) => s.type === type)?.value;
  if (typeof raw === "number") return raw;
  if (typeof raw === "string") {
    const n = parseFloat(raw.replace("%", ""));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function deriveExpectedGoals({
  fixtureStatistics,
  apiPrediction,
  odds,
  fallbackHome = 1.35,
  fallbackAway = 1.10,
}: {
  fixtureStatistics?: ApiFootballTeamStatistics[];
  apiPrediction?: ApiFootballPrediction;
  odds?: ApiFootballOdds;
  fallbackHome?: number;
  fallbackAway?: number;
}): ExpectedGoalsResult {
  const warnings: string[] = [];

  // 1. API xG from predictions.goals
  const rawHomeGoals = apiPrediction?.predictions?.goals?.home;
  const rawAwayGoals = apiPrediction?.predictions?.goals?.away;

  if (rawHomeGoals !== undefined && rawHomeGoals !== null && rawAwayGoals !== undefined && rawAwayGoals !== null) {
    const h = sanitizeExpectedGoal(rawHomeGoals, fallbackHome);
    const a = sanitizeExpectedGoal(rawAwayGoals, fallbackAway);
    if (h.clamped) warnings.push("Negative expected goals detected and clamped");
    if (a.clamped) warnings.push("Negative expected goals detected and clamped");
    if (h.value > 0.04 && a.value > 0.04) {
      return { home: h.value, away: a.value, source: "api-prediction-goals", confidence: 0.70, warnings };
    }
  }

  // 2. Statistics-based estimate
  const homeStats = fixtureStatistics?.[0];
  const awayStats = fixtureStatistics?.[1];

  if (homeStats || awayStats) {
    const homeShotsOnTarget = extractStatValue(homeStats, "Shots on Goal");
    const awayShotsOnTarget = extractStatValue(awayStats, "Shots on Goal");
    const homeTotalShots = extractStatValue(homeStats, "Total Shots");
    const awayTotalShots = extractStatValue(awayStats, "Total Shots");
    const homePossession = extractStatValue(homeStats, "Ball Possession");
    const awayPossession = extractStatValue(awayStats, "Ball Possession");

    if (homeShotsOnTarget > 0 || awayShotsOnTarget > 0 || homeTotalShots > 0) {
      const possessionFactor = homePossession > 0 ? homePossession / 100 : 0.5;
      const awayPossessionFactor = awayPossession > 0 ? awayPossession / 100 : 0.5;

      const homeXg = 0.35 * 1.2 + 0.40 * homeShotsOnTarget * 0.14 + 0.25 * homeTotalShots * 0.05 + 0.10 * possessionFactor;
      const awayXg = 0.35 * 1.0 + 0.40 * awayShotsOnTarget * 0.14 + 0.25 * awayTotalShots * 0.05 + 0.10 * awayPossessionFactor;

      const hSafe = sanitizeExpectedGoal(homeXg, fallbackHome);
      const aSafe = sanitizeExpectedGoal(awayXg, fallbackAway);
      if (hSafe.clamped || aSafe.clamped) warnings.push("Negative expected goals detected and clamped");
      warnings.push("Expected goals derived from limited statistics");

      return { home: hSafe.value, away: aSafe.value, source: "statistics-estimate", confidence: 0.50, warnings };
    }
  }

  // 3. Odds-based rough estimate (use implied total goals from over/under if available)
  // Fallback to league average split
  if (odds?.bookmakers?.length) {
    // Very rough: assume ~2.5 total goals, split by home advantage
    const total = 2.5;
    const homeShare = 0.54;
    const h = sanitizeExpectedGoal(total * homeShare, fallbackHome);
    const a = sanitizeExpectedGoal(total * (1 - homeShare), fallbackAway);
    warnings.push("xG unavailable; using fallback estimate");
    return { home: h.value, away: a.value, source: "odds-estimate", confidence: 0.35, warnings };
  }

  // 4. Fallback
  warnings.push("xG unavailable; using fallback estimate");
  return {
    home: fallbackHome,
    away: fallbackAway,
    source: "fallback",
    confidence: 0.20,
    warnings,
  };
}

export function xgSourceLabel(source: ExpectedGoalsSource): string {
  switch (source) {
    case "api-xg": return "API xG";
    case "api-prediction-goals": return "API prediction goals";
    case "statistics-estimate": return "Estimated xG";
    case "odds-estimate": return "Estimated xG";
    case "fallback": return "Fallback xG";
  }
}
