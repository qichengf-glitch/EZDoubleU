"use client";

import { ArrowBigUpDash, CandlestickChart, Flame, ShieldAlert, Waves } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { SignalCard } from "@/components/SignalCard";
import { useLiveAwareRefresh } from "@/hooks/useLiveAwareRefresh";
import type { AppMatch } from "@/lib/dataNormalizers";
import { formatPercent } from "@/lib/modelUtils";

type FixturesResponse = {
  source: "api-football" | "fallback";
  data: AppMatch[];
};

export default function SignalsPage() {
  const [data, setData] = useState<FixturesResponse | null>(null);
  const [error, setError] = useState(false);

  const loadFixtures = useCallback(async () => {
    try {
      const response = await fetch("/api/api-football/fixtures", { cache: "no-store" });
      setData((await response.json()) as FixturesResponse);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void loadFixtures();
  }, [loadFixtures]);

  useLiveAwareRefresh(loadFixtures, data?.data ?? [], { enabled: Boolean(data) && !error });

  if (error) {
    return <ErrorState />;
  }

  if (!data) {
    return <LoadingState label="Loading signal stack..." />;
  }

  const matches = data.data;
  const highestWinConfidence = matches.reduce((best, match) => {
    const current = Math.max(match.probabilities?.homeWin ?? 0, match.probabilities?.draw ?? 0, match.probabilities?.awayWin ?? 0);
    const bestValue = Math.max(best.probabilities?.homeWin ?? 0, best.probabilities?.draw ?? 0, best.probabilities?.awayWin ?? 0);
    return current > bestValue ? match : best;
  }, matches[0]);

  const biggestGap = matches.reduce((best, match) => {
    const current = Math.abs((match.modelProbabilities?.homeWin ?? 0) - (match.marketProbabilities?.homeWin ?? 0));
    const bestValue = Math.abs((best.modelProbabilities?.homeWin ?? 0) - (best.marketProbabilities?.homeWin ?? 0));
    return current > bestValue ? match : best;
  }, matches[0]);

  const players = matches.flatMap((match) => match.players ?? []);
  const topGoalThreat = players.sort((left, right) => right.goalProbability - left.goalProbability)[0];
  const topAssistThreat = [...players].sort((left, right) => right.assistProbability - left.assistProbability)[0];
  const upsetWatch = matches
    .filter((match) => (match.marketProbabilities?.awayWin ?? 0) > (match.modelProbabilities?.awayWin ?? 0))
    .sort(
      (left, right) =>
        Math.abs((right.marketProbabilities?.awayWin ?? 0) - (right.modelProbabilities?.awayWin ?? 0)) -
        Math.abs((left.marketProbabilities?.awayWin ?? 0) - (left.modelProbabilities?.awayWin ?? 0)),
    )[0];

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Signals</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">Priority Match Intelligence</h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <SignalCard
          title="Highest Win Confidence"
          value={`${highestWinConfidence.homeTeam.name} vs ${highestWinConfidence.awayTeam.name}`}
          detail={formatPercent(
            Math.max(
              highestWinConfidence.probabilities?.homeWin ?? 0,
              highestWinConfidence.probabilities?.draw ?? 0,
              highestWinConfidence.probabilities?.awayWin ?? 0,
            ),
          )}
          icon={CandlestickChart}
          accent="bg-gradient-to-r from-wc-blue to-blue-600"
        />
        <SignalCard
          title="Biggest Model vs Market Gap"
          value={formatPercent(Math.abs((biggestGap.modelProbabilities?.homeWin ?? 0) - (biggestGap.marketProbabilities?.homeWin ?? 0)))}
          detail={`${biggestGap.homeTeam.name} vs ${biggestGap.awayTeam.name}`}
          icon={ArrowBigUpDash}
          accent="bg-gradient-to-r from-wc-blue to-wc-red"
        />
        <SignalCard
          title="Top Goal Threat"
          value={topGoalThreat?.name ?? "Pending"}
          detail={topGoalThreat ? `${topGoalThreat.team} • ${formatPercent(topGoalThreat.goalProbability)}` : "No player data"}
          icon={Flame}
          accent="bg-gradient-to-r from-wc-red to-red-600"
        />
        <SignalCard
          title="Top Assist Threat"
          value={topAssistThreat?.name ?? "Pending"}
          detail={topAssistThreat ? `${topAssistThreat.team} • ${formatPercent(topAssistThreat.assistProbability)}` : "No player data"}
          icon={Waves}
          accent="bg-gradient-to-r from-wc-green to-wc-blue"
        />
        <SignalCard
          title="Upset Watch"
          value={upsetWatch ? `${upsetWatch.homeTeam.name} vs ${upsetWatch.awayTeam.name}` : "Stable market"}
          detail="Model disagreement with market-derived away edge."
          icon={ShieldAlert}
          accent="bg-gradient-to-r from-wc-red to-wc-green"
        />
        <SignalCard
          title="Sentiment Momentum Placeholder"
          value="4%"
          detail="Reserved for future X sentiment pipeline adjustments."
          icon={CandlestickChart}
          accent="bg-gradient-to-r from-wc-green to-emerald-600"
        />
      </div>
    </div>
  );
}
