"use client";

import { useCallback, useEffect, useState } from "react";

import { ErrorState } from "@/components/ErrorState";
import { LineupsPanel } from "@/components/LineupsPanel";
import { LiveEventTimeline } from "@/components/LiveEventTimeline";
import { LoadingState } from "@/components/LoadingState";
import { MatchHeader } from "@/components/MatchHeader";
import { PlayerImpactTable } from "@/components/PlayerImpactTable";
import { ProbabilityBar } from "@/components/ProbabilityBar";
import { ScoreMatrix } from "@/components/ScoreMatrix";
import { TotalGoalsCard } from "@/components/TotalGoalsCard";
import { useLiveAwareRefresh } from "@/hooks/useLiveAwareRefresh";
import type { AppMatch } from "@/lib/dataNormalizers";
import type { ExpectedGoalsResult } from "@/lib/expectedGoals";
import { xgSourceLabel } from "@/lib/expectedGoals";
import type { FinalPredictionBundle, PredictionSource } from "@/lib/predictionSources";

type MatchResponse = {
  source: "api-football" | "fallback";
  data: AppMatch;
};

type FixturesResponse = {
  source: "api-football" | "fallback";
  data: AppMatch[];
};

function StatusPill({ status }: { status: PredictionSource["status"] }) {
  const map: Record<PredictionSource["status"], { label: string; cls: string }> = {
    available: { label: "Available", cls: "bg-emerald-100 text-emerald-700" },
    partial: { label: "Partial", cls: "bg-amber-100 text-amber-700" },
    unavailable: { label: "Unavailable", cls: "bg-slate-100 text-slate-500" },
    fallback: { label: "Fallback", cls: "bg-rose-100 text-rose-600" },
  };
  const { label, cls } = map[status];
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${cls}`}>
      {label}
    </span>
  );
}

function ConfidencePill({ label }: { label: "Low" | "Medium" | "High" }) {
  const map = {
    High: "bg-emerald-100 text-emerald-700",
    Medium: "bg-amber-100 text-amber-700",
    Low: "bg-rose-100 text-rose-600",
  };
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${map[label]}`}>
      {label} Confidence
    </span>
  );
}

function ProbRow({ label, prob }: { label: string; prob: { homeWin: number; draw: number; awayWin: number } }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-32 shrink-0 text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">
        {Math.round(prob.homeWin * 100)}% / {Math.round(prob.draw * 100)}% / {Math.round(prob.awayWin * 100)}%
      </span>
      <span className="text-xs text-slate-400">(H / D / A)</span>
    </div>
  );
}

function SourceSection({ source }: { source?: PredictionSource }) {
  if (!source) return null;
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-center gap-2">
        <p className="text-sm font-semibold text-slate-700">{source.label}</p>
        <StatusPill status={source.status} />
      </div>
      {source.probability && source.status !== "unavailable" ? (
        <ProbRow label="" prob={source.probability} />
      ) : null}
      <p className="mt-2 text-xs text-slate-400">{source.explanation}</p>
    </div>
  );
}

function PredictionBundlePanel({
  bundle,
  homeTeamName,
  awayTeamName,
}: {
  bundle: FinalPredictionBundle;
  homeTeamName: string;
  awayTeamName: string;
}) {
  return (
    <div className="panel p-5 space-y-5">
      <div>
        <p className="eyebrow">Final Match Outlook</p>
        <div className="mt-3 flex items-center gap-3">
          <ConfidencePill label={bundle.confidenceLabel} />
        </div>
        <div className="mt-3 flex gap-6 text-sm">
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900">{Math.round(bundle.finalProbability.homeWin * 100)}%</p>
            <p className="text-xs text-slate-500">{homeTeamName}</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900">{Math.round(bundle.finalProbability.draw * 100)}%</p>
            <p className="text-xs text-slate-500">Draw</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900">{Math.round(bundle.finalProbability.awayWin * 100)}%</p>
            <p className="text-xs text-slate-500">{awayTeamName}</p>
          </div>
        </div>
        {bundle.sourceWeights.poisson + bundle.sourceWeights.market + bundle.sourceWeights.sportsApi > 0 ? (
          <p className="mt-2 text-xs text-slate-400">
            Weights — Poisson: {Math.round(bundle.sourceWeights.poisson * 100)}% · Market: {Math.round(bundle.sourceWeights.market * 100)}% · Sports API: {Math.round(bundle.sourceWeights.sportsApi * 100)}%
          </p>
        ) : null}
        {bundle.warnings.length > 0 ? (
          <ul className="mt-3 space-y-1">
            {bundle.warnings.map((w) => (
              <li key={w} className="flex items-start gap-1.5 text-xs text-amber-600">
                <span>⚠</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Prediction Sources</p>
        <SourceSection source={bundle.sportsApiPrediction} />
        <SourceSection source={bundle.marketConsensus} />
        <SourceSection source={bundle.poissonModel} />
      </div>
    </div>
  );
}

function ExpectedGoalsPanel({
  expectedGoals,
  homeTeamName,
  awayTeamName,
}: {
  expectedGoals: AppMatch["expectedGoals"];
  homeTeamName: string;
  awayTeamName: string;
}) {
  if (!expectedGoals) return null;

  const home = expectedGoals.home;
  const away = expectedGoals.away;
  const safeHome = Math.max(home, 0);
  const safeAway = Math.max(away, 0);
  const source = "source" in expectedGoals ? (expectedGoals as ExpectedGoalsResult).source : "fallback";
  const label = xgSourceLabel(source);
  const isFallback = source === "fallback";
  const isEstimated = source === "statistics-estimate" || source === "odds-estimate";

  return (
    <div className="panel p-5">
      <p className="eyebrow">Expected Goals</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">{homeTeamName}</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{safeHome.toFixed(2)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">{awayTeamName}</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{safeAway.toFixed(2)}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-400">Source: {label}</p>
      {isFallback ? (
        <p className="mt-1 text-xs text-amber-600">⚠ Fallback xG estimate used</p>
      ) : isEstimated ? (
        <p className="mt-1 text-xs text-slate-400">Estimated from available match statistics</p>
      ) : null}
    </div>
  );
}

export default function MatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState<string>("");
  const [matchPayload, setMatchPayload] = useState<MatchResponse | null>(null);
  const [fixturesPayload, setFixturesPayload] = useState<FixturesResponse | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    void params.then((resolved) => setId(resolved.id));
  }, [params]);

  const loadMatch = useCallback(async () => {
    if (!id) return;

    try {
      const [matchResult, fixturesResult] = await Promise.allSettled([
        fetch(`/api/api-football/fixture/${id}`, { cache: "no-store" }),
        fetch("/api/api-football/fixtures", { cache: "no-store" }),
      ]);

      if (matchResult.status !== "fulfilled") throw new Error("Failed to load match detail");

      const matchJson = (await matchResult.value.json()) as MatchResponse;
      setMatchPayload(matchJson);

      if (fixturesResult.status === "fulfilled") {
        setFixturesPayload((await fixturesResult.value.json()) as FixturesResponse);
      } else {
        setFixturesPayload({ source: "fallback", data: [] });
      }

      setError(false);
    } catch {
      setError(true);
    }
  }, [id]);

  useEffect(() => {
    void loadMatch();
  }, [loadMatch]);

  const matchesForPolling = matchPayload
    ? [matchPayload.data, ...(fixturesPayload?.data ?? [])]
    : [];

  useLiveAwareRefresh(loadMatch, matchesForPolling, {
    enabled: Boolean(id && matchPayload && !error),
  });

  if (error) return <ErrorState />;
  if (!matchPayload || !fixturesPayload) return <LoadingState label="Loading match detail..." />;

  const match = matchPayload.data;
  const bundle = match.predictionBundle;

  return (
    <div className="space-y-6">
      <MatchHeader match={match} source={matchPayload.source} />
      <LiveEventTimeline match={match} />

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <div className="space-y-6">
          {bundle ? (
            <PredictionBundlePanel
              bundle={bundle}
              homeTeamName={match.homeTeam.name}
              awayTeamName={match.awayTeam.name}
            />
          ) : (
            <div className="panel p-5">
              <p className="eyebrow">Win Probability</p>
              {match.probabilities ? (
                <div className="mt-4">
                  <ProbabilityBar probability={match.probabilities} />
                </div>
              ) : null}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <ExpectedGoalsPanel
              expectedGoals={match.expectedGoals}
              homeTeamName={match.homeTeam.name}
              awayTeamName={match.awayTeam.name}
            />
            {match.totalGoals ? <TotalGoalsCard totals={match.totalGoals} /> : null}
          </div>

          {match.topScores ? <ScoreMatrix scores={match.topScores} /> : null}

          {match.players && match.players.length > 0 ? (
            <PlayerImpactTable players={match.players} />
          ) : null}
        </div>

        <div className="space-y-6">
          <LineupsPanel lineups={match.lineups ?? []} />

          <div className="panel border-wc-blue/15 bg-wc-blue/5 p-5 text-sm text-slate-700">
            EZDoubleU provides sports analytics, fan sentiment, and AI-generated predictions for
            informational and entertainment purposes only. It does not accept, process, or facilitate
            wagers. Users are responsible for complying with local laws.
          </div>
        </div>
      </div>
    </div>
  );
}
