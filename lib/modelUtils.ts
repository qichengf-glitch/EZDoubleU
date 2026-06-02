export type ProbabilityInput = {
  homeWin: number;
  draw: number;
  awayWin: number;
};

export type ScoreProbability = {
  homeGoals: number;
  awayGoals: number;
  score: string;
  probability: number;
};

export function normalizeProbabilities(input: ProbabilityInput): ProbabilityInput {
  const values = [input.homeWin, input.draw, input.awayWin].map((value) =>
    value > 1 ? value / 100 : value,
  );
  const total = values.reduce((sum, value) => sum + value, 0);

  if (!Number.isFinite(total) || total <= 0) {
    return { homeWin: 1 / 3, draw: 1 / 3, awayWin: 1 / 3 };
  }

  return {
    homeWin: values[0] / total,
    draw: values[1] / total,
    awayWin: values[2] / total,
  };
}

export function convertAmericanOddsToImpliedProbability(odds: number) {
  if (odds === 0) {
    return 0;
  }

  if (odds > 0) {
    return 100 / (odds + 100);
  }

  return Math.abs(odds) / (Math.abs(odds) + 100);
}

export function convertDecimalOddsToImpliedProbability(odds: number) {
  if (!Number.isFinite(odds) || odds <= 0) {
    return 0;
  }

  return 1 / odds;
}

export function blendProbabilities(
  modelProb?: ProbabilityInput,
  marketProb?: ProbabilityInput,
  apiProb?: ProbabilityInput,
  sentimentProb?: ProbabilityInput,
  weights: {
    model: number;
    market: number;
    api: number;
    sentiment: number;
  } = {
    model: 0.52,
    market: 0.34,
    api: 0.1,
    sentiment: 0.04,
  },
) {
  const sources = [
    { prob: modelProb, weight: weights.model },
    { prob: marketProb, weight: weights.market },
    { prob: apiProb, weight: weights.api },
    { prob: sentimentProb, weight: weights.sentiment },
  ].filter((entry) => entry.prob && entry.weight > 0) as {
    prob: ProbabilityInput;
    weight: number;
  }[];

  if (sources.length === 0) {
    return normalizeProbabilities({ homeWin: 1 / 3, draw: 1 / 3, awayWin: 1 / 3 });
  }

  const aggregate = sources.reduce(
    (acc, entry) => {
      const normalized = normalizeProbabilities(entry.prob);
      acc.homeWin += normalized.homeWin * entry.weight;
      acc.draw += normalized.draw * entry.weight;
      acc.awayWin += normalized.awayWin * entry.weight;
      acc.weight += entry.weight;
      return acc;
    },
    { homeWin: 0, draw: 0, awayWin: 0, weight: 0 },
  );

  return normalizeProbabilities({
    homeWin: aggregate.homeWin / aggregate.weight,
    draw: aggregate.draw / aggregate.weight,
    awayWin: aggregate.awayWin / aggregate.weight,
  });
}

export function formatPercent(value: number) {
  return `${Math.round((value > 1 ? value / 100 : value) * 100)}%`;
}

export function calculatePoissonProbability(lambda: number, k: number) {
  const safeLambda = Math.max(lambda, 0.01);
  const numerator = Math.pow(safeLambda, k) * Math.exp(-safeLambda);
  let denominator = 1;

  for (let i = 2; i <= k; i += 1) {
    denominator *= i;
  }

  return numerator / denominator;
}

export function generateScoreProbabilities(homeXg: number, awayXg: number, maxGoals = 5) {
  const scores: ScoreProbability[] = [];

  for (let homeGoals = 0; homeGoals <= maxGoals; homeGoals += 1) {
    for (let awayGoals = 0; awayGoals <= maxGoals; awayGoals += 1) {
      const probability =
        calculatePoissonProbability(homeXg, homeGoals) *
        calculatePoissonProbability(awayXg, awayGoals);

      scores.push({
        homeGoals,
        awayGoals,
        score: `${homeGoals}-${awayGoals}`,
        probability,
      });
    }
  }

  const total = scores.reduce((sum, score) => sum + score.probability, 0);

  return scores
    .map((score) => ({
      ...score,
      probability: total > 0 ? score.probability / total : score.probability,
    }))
    .sort((left, right) => right.probability - left.probability);
}

export function calculateWinDrawLossFromScores(scoreProbabilities: ScoreProbability[]) {
  return normalizeProbabilities(
    scoreProbabilities.reduce(
      (acc, score) => {
        if (score.homeGoals > score.awayGoals) {
          acc.homeWin += score.probability;
        } else if (score.homeGoals < score.awayGoals) {
          acc.awayWin += score.probability;
        } else {
          acc.draw += score.probability;
        }

        return acc;
      },
      { homeWin: 0, draw: 0, awayWin: 0 },
    ),
  );
}

export function calculateTotalGoalsProbabilities(scoreProbabilities: ScoreProbability[]) {
  const totals = scoreProbabilities.reduce(
    (acc, score) => {
      const totalGoals = score.homeGoals + score.awayGoals;
      if (totalGoals > 0.5) acc.over05 += score.probability;
      if (totalGoals > 1.5) acc.over15 += score.probability;
      if (totalGoals > 2.5) acc.over25 += score.probability;
      if (totalGoals > 3.5) acc.over35 += score.probability;
      return acc;
    },
    { over05: 0, over15: 0, over25: 0, over35: 0 },
  );

  return totals;
}
