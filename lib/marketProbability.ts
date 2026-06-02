import type { ApiFootballOdds } from "@/lib/apiFootballTypes";
import type { PredictionSource, Probability3Way } from "@/lib/predictionSources";
import { normalizeProbability3Way } from "@/lib/predictionSources";

export function americanOddsToImpliedProbability(odds: number): number {
  if (!Number.isFinite(odds) || odds === 0) return 0;
  if (odds > 0) return 100 / (odds + 100);
  return Math.abs(odds) / (Math.abs(odds) + 100);
}

export function decimalOddsToImpliedProbability(odds: number): number {
  if (!Number.isFinite(odds) || odds <= 1) return 0;
  return 1 / odds;
}

export function normalizeBookmakerMargin(prob: Probability3Way): Probability3Way {
  return normalizeProbability3Way(prob);
}

type BookmakerOdds = {
  bookmakerId?: number | string;
  bookmakerName: string;
  homeOdd?: number;
  drawOdd?: number;
  awayOdd?: number;
  rawProbability?: Probability3Way;
  noVigProbability?: Probability3Way;
};

const MATCH_WINNER_NAMES = new Set([
  "Match Winner",
  "1X2",
  "Home/Draw/Away",
  "Match Result",
  "Full Time Result",
]);

const HOME_VALUES = new Set(["Home", "1", "home"]);
const DRAW_VALUES = new Set(["Draw", "X", "draw", "x"]);
const AWAY_VALUES = new Set(["Away", "2", "away"]);

export function extractBookmaker1X2Odds(
  apiFootballOddsResponse?: ApiFootballOdds,
): BookmakerOdds[] {
  if (!apiFootballOddsResponse?.bookmakers?.length) return [];

  const results: BookmakerOdds[] = [];

  for (const bookmaker of apiFootballOddsResponse.bookmakers) {
    const market = bookmaker.bets?.find((bet) => MATCH_WINNER_NAMES.has(bet.name ?? ""));
    if (!market?.values?.length) continue;

    const homeEntry = market.values.find((v) => HOME_VALUES.has(v.value));
    const drawEntry = market.values.find((v) => DRAW_VALUES.has(v.value));
    const awayEntry = market.values.find((v) => AWAY_VALUES.has(v.value));

    if (!homeEntry || !drawEntry || !awayEntry) continue;

    const homeOdd = parseFloat(homeEntry.odd);
    const drawOdd = parseFloat(drawEntry.odd);
    const awayOdd = parseFloat(awayEntry.odd);

    if (!Number.isFinite(homeOdd) || !Number.isFinite(drawOdd) || !Number.isFinite(awayOdd)) continue;
    if (homeOdd <= 1 || drawOdd <= 1 || awayOdd <= 1) continue;

    const raw: Probability3Way = {
      homeWin: decimalOddsToImpliedProbability(homeOdd),
      draw: decimalOddsToImpliedProbability(drawOdd),
      awayWin: decimalOddsToImpliedProbability(awayOdd),
    };

    results.push({
      bookmakerId: bookmaker.id,
      bookmakerName: bookmaker.name ?? `Bookmaker ${bookmaker.id ?? results.length}`,
      homeOdd,
      drawOdd,
      awayOdd,
      rawProbability: raw,
      noVigProbability: normalizeBookmakerMargin(raw),
    });
  }

  return results;
}

export function buildMarketConsensus(
  apiFootballOddsResponse?: ApiFootballOdds,
): PredictionSource {
  const bookmakers = extractBookmaker1X2Odds(apiFootballOddsResponse);
  const valid = bookmakers.filter((b) => b.noVigProbability !== undefined);

  if (valid.length === 0) {
    return {
      name: "market-consensus",
      label: "Market Consensus",
      status: "unavailable",
      confidence: 0,
      explanation: "No complete 1X2 market was available.",
    };
  }

  // Average no-vig probabilities across bookmakers
  const avg = valid.reduce(
    (acc, b) => {
      acc.homeWin += b.noVigProbability!.homeWin;
      acc.draw += b.noVigProbability!.draw;
      acc.awayWin += b.noVigProbability!.awayWin;
      return acc;
    },
    { homeWin: 0, draw: 0, awayWin: 0 },
  );

  const n = valid.length;
  const probability = normalizeProbability3Way({
    homeWin: avg.homeWin / n,
    draw: avg.draw / n,
    awayWin: avg.awayWin / n,
  });

  let status: PredictionSource["status"];
  let confidence: number;
  let explanation: string;

  if (n === 1) {
    status = "partial";
    confidence = 0.45;
    explanation = `Only one bookmaker was available (${valid[0].bookmakerName}); market consensus is limited. Market Consensus is estimated from available bookmaker 1X2 odds after removing bookmaker margin.`;
  } else if (n === 2) {
    status = "available";
    confidence = 0.60;
    explanation = `Aggregated from ${n} bookmakers after removing bookmaker margin. Market Consensus is estimated from available bookmaker 1X2 odds after removing bookmaker margin.`;
  } else if (n === 3) {
    status = "available";
    confidence = 0.70;
    explanation = `Aggregated from ${n} bookmakers after removing bookmaker margin. Market Consensus is estimated from available bookmaker 1X2 odds after removing bookmaker margin.`;
  } else {
    status = "available";
    confidence = 0.80;
    explanation = `Aggregated from ${n} bookmakers after removing bookmaker margin. Market Consensus is estimated from available bookmaker 1X2 odds after removing bookmaker margin.`;
  }

  return {
    name: "market-consensus",
    label: "Market Consensus",
    status,
    probability,
    confidence,
    explanation,
  };
}
