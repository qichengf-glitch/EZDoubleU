import type { ExpectedGoalsResult } from "@/lib/expectedGoals";
import type { PredictionSource, Probability3Way } from "@/lib/predictionSources";
import { normalizeProbability3Way } from "@/lib/predictionSources";

export type ScoreProbability = {
  homeGoals: number;
  awayGoals: number;
  score: string;
  probability: number;
};

export function calculatePoissonProbability(lambda: number, k: number): number {
  const safeLambda = Math.max(lambda, 0.01);
  const numerator = Math.pow(safeLambda, k) * Math.exp(-safeLambda);
  let denominator = 1;
  for (let i = 2; i <= k; i++) denominator *= i;
  return numerator / denominator;
}

export function generateScoreProbabilities(
  homeXg: number,
  awayXg: number,
  maxGoals = 6,
): ScoreProbability[] {
  const safeHome = Math.max(homeXg, 0.05);
  const safeAway = Math.max(awayXg, 0.05);
  const scores: ScoreProbability[] = [];

  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      scores.push({
        homeGoals: h,
        awayGoals: a,
        score: `${h}-${a}`,
        probability: calculatePoissonProbability(safeHome, h) * calculatePoissonProbability(safeAway, a),
      });
    }
  }

  const total = scores.reduce((s, e) => s + e.probability, 0);
  return scores
    .map((e) => ({ ...e, probability: total > 0 ? e.probability / total : e.probability }))
    .sort((a, b) => b.probability - a.probability);
}

export function calculateWinDrawLossFromScores(scores: ScoreProbability[]): Probability3Way {
  return normalizeProbability3Way(
    scores.reduce(
      (acc, s) => {
        if (s.homeGoals > s.awayGoals) acc.homeWin += s.probability;
        else if (s.homeGoals < s.awayGoals) acc.awayWin += s.probability;
        else acc.draw += s.probability;
        return acc;
      },
      { homeWin: 0, draw: 0, awayWin: 0 },
    ),
  );
}

export function calculateTotalGoalsProbabilities(scores: ScoreProbability[]) {
  return scores.reduce(
    (acc, s) => {
      const total = s.homeGoals + s.awayGoals;
      if (total > 0.5) acc.over05 += s.probability;
      if (total > 1.5) acc.over15 += s.probability;
      if (total > 2.5) acc.over25 += s.probability;
      if (total > 3.5) acc.over35 += s.probability;
      return acc;
    },
    { over05: 0, over15: 0, over25: 0, over35: 0 },
  );
}

const CONFIDENCE_BY_SOURCE: Record<ExpectedGoalsResult["source"], number> = {
  "api-xg": 0.80,
  "api-prediction-goals": 0.70,
  "statistics-estimate": 0.55,
  "odds-estimate": 0.50,
  "fallback": 0.30,
};

export function buildPoissonPrediction(expectedGoals: ExpectedGoalsResult): PredictionSource {
  const safeHome = Math.max(expectedGoals.home, 0.05);
  const safeAway = Math.max(expectedGoals.away, 0.05);
  const scores = generateScoreProbabilities(safeHome, safeAway);
  const probability = calculateWinDrawLossFromScores(scores);
  const confidence = CONFIDENCE_BY_SOURCE[expectedGoals.source];

  const status: PredictionSource["status"] =
    expectedGoals.source === "api-xg" || expectedGoals.source === "api-prediction-goals"
      ? "available"
      : expectedGoals.source === "fallback"
        ? "fallback"
        : "partial";

  return {
    name: "poisson-model",
    label: "Poisson Model",
    status,
    probability,
    confidence,
    explanation: "Generated from expected goals using a Poisson score distribution.",
  };
}
