import type { FinalPredictionBundle, PredictionSource, Probability3Way } from "@/lib/predictionSources";
import { normalizeProbability3Way } from "@/lib/predictionSources";

const FALLBACK_PROBABILITY: Probability3Way = { homeWin: 0.40, draw: 0.28, awayWin: 0.32 };

function isUsable(source?: PredictionSource): source is PredictionSource & { probability: Probability3Way } {
  return Boolean(
    source &&
    source.status !== "unavailable" &&
    source.probability &&
    source.confidence > 0,
  );
}

export function buildFinalPredictionBundle({
  sportsApiPrediction,
  marketConsensus,
  poissonModel,
}: {
  sportsApiPrediction?: PredictionSource;
  marketConsensus?: PredictionSource;
  poissonModel?: PredictionSource;
}): FinalPredictionBundle {
  const warnings: string[] = [];

  const apiUsable = isUsable(sportsApiPrediction);
  const marketUsable = isUsable(marketConsensus);
  const poissonUsable = isUsable(poissonModel);

  if (!apiUsable) warnings.push("Sports API prediction unavailable");
  if (!marketUsable) warnings.push("Market consensus unavailable");
  if (poissonModel?.status === "fallback") warnings.push("Poisson model using fallback xG");
  if (marketConsensus?.status === "partial") warnings.push("Only one bookmaker available");

  // Base weights
  const baseWeights = { sportsApi: 0.20, market: 0.30, poisson: 0.50, sentiment: 0.00 };

  // Raw effective weights = base * confidence (zero out unavailable sources)
  const rawWeights = {
    sportsApi: apiUsable ? baseWeights.sportsApi * sportsApiPrediction.confidence : 0,
    market: marketUsable ? baseWeights.market * marketConsensus.confidence : 0,
    poisson: poissonUsable ? baseWeights.poisson * poissonModel.confidence : 0,
    sentiment: 0,
  };

  const totalRaw = rawWeights.sportsApi + rawWeights.market + rawWeights.poisson;

  if (totalRaw <= 0) {
    warnings.push("Only one prediction source available");
    return {
      finalProbability: FALLBACK_PROBABILITY,
      sportsApiPrediction,
      marketConsensus,
      poissonModel,
      sourceWeights: { sportsApi: 0, market: 0, poisson: 0, sentiment: 0 },
      confidenceLabel: "Low",
      warnings,
    };
  }

  const normalizedWeights = {
    sportsApi: rawWeights.sportsApi / totalRaw,
    market: rawWeights.market / totalRaw,
    poisson: rawWeights.poisson / totalRaw,
    sentiment: 0,
  };

  // Weighted blend
  const blend: Probability3Way = { homeWin: 0, draw: 0, awayWin: 0 };

  if (apiUsable) {
    blend.homeWin += sportsApiPrediction.probability.homeWin * normalizedWeights.sportsApi;
    blend.draw += sportsApiPrediction.probability.draw * normalizedWeights.sportsApi;
    blend.awayWin += sportsApiPrediction.probability.awayWin * normalizedWeights.sportsApi;
  }
  if (marketUsable) {
    blend.homeWin += marketConsensus.probability.homeWin * normalizedWeights.market;
    blend.draw += marketConsensus.probability.draw * normalizedWeights.market;
    blend.awayWin += marketConsensus.probability.awayWin * normalizedWeights.market;
  }
  if (poissonUsable) {
    blend.homeWin += poissonModel.probability.homeWin * normalizedWeights.poisson;
    blend.draw += poissonModel.probability.draw * normalizedWeights.poisson;
    blend.awayWin += poissonModel.probability.awayWin * normalizedWeights.poisson;
  }

  const finalProbability = normalizeProbability3Way(blend);

  // Confidence label
  const availableCount = [apiUsable, marketUsable, poissonUsable].filter(Boolean).length;
  const avgConfidence =
    ([
      apiUsable ? sportsApiPrediction.confidence : 0,
      marketUsable ? marketConsensus.confidence : 0,
      poissonUsable ? poissonModel.confidence : 0,
    ]
      .filter((c) => c > 0)
      .reduce((a, b) => a + b, 0)) / Math.max(availableCount, 1);

  if (availableCount === 1) warnings.push("Only one prediction source available");

  const confidenceLabel: FinalPredictionBundle["confidenceLabel"] =
    availableCount >= 2 && avgConfidence >= 0.70
      ? "High"
      : availableCount >= 1 && avgConfidence >= 0.45
        ? "Medium"
        : "Low";

  return {
    finalProbability,
    sportsApiPrediction,
    marketConsensus,
    poissonModel,
    sourceWeights: normalizedWeights,
    confidenceLabel,
    warnings,
  };
}
