export type Probability3Way = {
  homeWin: number;
  draw: number;
  awayWin: number;
};

export type ProbabilitySourceStatus =
  | "available"
  | "partial"
  | "unavailable"
  | "fallback";

export type PredictionSource = {
  name:
    | "sports-api"
    | "market-consensus"
    | "poisson-model"
    | "sentiment-adjustment"
    | "fallback";
  label: string;
  status: ProbabilitySourceStatus;
  probability?: Probability3Way;
  confidence: number;
  explanation: string;
};

export type FinalPredictionBundle = {
  finalProbability: Probability3Way;
  sportsApiPrediction?: PredictionSource;
  marketConsensus?: PredictionSource;
  poissonModel?: PredictionSource;
  sourceWeights: {
    sportsApi: number;
    market: number;
    poisson: number;
    sentiment: number;
  };
  confidenceLabel: "Low" | "Medium" | "High";
  warnings: string[];
};

export function normalizeProbability3Way(p: Probability3Way): Probability3Way {
  const total = p.homeWin + p.draw + p.awayWin;
  if (!Number.isFinite(total) || total <= 0) {
    return { homeWin: 1 / 3, draw: 1 / 3, awayWin: 1 / 3 };
  }
  return {
    homeWin: p.homeWin / total,
    draw: p.draw / total,
    awayWin: p.awayWin / total,
  };
}
