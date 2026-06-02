import type { ApiFootballPrediction } from "@/lib/apiFootballTypes";
import type { PredictionSource } from "@/lib/predictionSources";
import { normalizeProbability3Way } from "@/lib/predictionSources";

function parsePercent(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const n = parseFloat(value.replace("%", "").trim());
  return Number.isFinite(n) ? n / 100 : undefined;
}

export function extractApiFootballPrediction(
  apiPredictionResponse?: ApiFootballPrediction,
): PredictionSource {
  if (!apiPredictionResponse?.predictions) {
    return {
      name: "sports-api",
      label: "Sports API Prediction",
      status: "unavailable",
      confidence: 0,
      explanation: "Provided by API-Football predictions endpoint when available.",
    };
  }

  const pct = apiPredictionResponse.predictions.percent;
  const homeRaw = parsePercent(pct?.home);
  const drawRaw = parsePercent(pct?.draw);
  const awayRaw = parsePercent(pct?.away);

  if (
    homeRaw !== undefined &&
    drawRaw !== undefined &&
    awayRaw !== undefined &&
    homeRaw + drawRaw + awayRaw > 0
  ) {
    const probability = normalizeProbability3Way({
      homeWin: homeRaw,
      draw: drawRaw,
      awayWin: awayRaw,
    });

    return {
      name: "sports-api",
      label: "Sports API Prediction",
      status: "available",
      probability,
      confidence: 0.75,
      explanation: "Provided by API-Football predictions endpoint when available.",
    };
  }

  // Has prediction data but no reliable 3-way percentages
  const hasWinner = Boolean(apiPredictionResponse.predictions.winner?.id);
  const hasAdvice = Boolean(apiPredictionResponse.predictions.advice);

  if (hasWinner || hasAdvice) {
    return {
      name: "sports-api",
      label: "Sports API Prediction",
      status: "partial",
      confidence: 0.30,
      explanation:
        "API-Football provided a prediction but no reliable 3-way percentage breakdown.",
    };
  }

  return {
    name: "sports-api",
    label: "Sports API Prediction",
    status: "unavailable",
    confidence: 0,
    explanation: "Provided by API-Football predictions endpoint when available.",
  };
}
