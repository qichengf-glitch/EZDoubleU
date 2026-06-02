import Link from "next/link";
import { ArrowUpRight, Radar } from "lucide-react";

import { CountryFlag } from "@/components/CountryFlag";
import { ProbabilityBar } from "@/components/ProbabilityBar";
import { SourceBadge } from "@/components/SourceBadge";
import type { AppMatch } from "@/lib/dataNormalizers";
import { formatPercent } from "@/lib/modelUtils";

function confidenceLabel(match: AppMatch) {
  const maxProbability = Math.max(
    match.probabilities?.homeWin ?? 0,
    match.probabilities?.draw ?? 0,
    match.probabilities?.awayWin ?? 0,
  );

  if (maxProbability >= 0.6) {
    return "High confidence";
  }

  if (maxProbability >= 0.46) {
    return "Medium confidence";
  }

  return "Balanced";
}

export function MatchCard({
  match,
  source,
}: {
  match: AppMatch;
  source: "api-football" | "fallback";
}) {
  return (
    <Link
      href={`/matches/${match.id}`}
      className="panel group block overflow-hidden p-5 transition hover:-translate-y-0.5 hover:border-wc-blue/25 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{match.stage ?? "Fixture"}</p>
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-3 text-lg font-semibold text-slate-900">
              <CountryFlag country={match.homeTeam.country ?? match.homeTeam.name} code={match.homeTeam.code} flagEmoji={match.homeTeam.flagEmoji} logo={match.homeTeam.logo} />
              <span>{match.homeTeam.name}</span>
            </div>
            <div className="flex items-center gap-3 text-lg font-semibold text-slate-900">
              <CountryFlag country={match.awayTeam.country ?? match.awayTeam.name} code={match.awayTeam.code} flagEmoji={match.awayTeam.flagEmoji} logo={match.awayTeam.logo} />
              <span>{match.awayTeam.name}</span>
            </div>
          </div>
        </div>
        <ArrowUpRight className="h-5 w-5 text-slate-400 transition group-hover:text-wc-blue" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <span>{new Date(match.kickoffTime).toLocaleString()}</span>
        <span>•</span>
        <span>{match.venue ?? "Venue pending"}</span>
      </div>

      {match.probabilities ? (
        <div className="mt-5">
          <ProbabilityBar probability={match.probabilities} />
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Final AI</p>
          <p className="mt-2 text-sm font-medium text-slate-900">
            {match.probabilities
              ? formatPercent(Math.max(match.probabilities.homeWin, match.probabilities.draw, match.probabilities.awayWin))
              : "N/A"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Predicted score</p>
          <p className="mt-2 text-sm font-medium text-slate-900">{match.topScores?.[0]?.score ?? "Pending"}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Signal state</p>
          <p className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-slate-900">
            <Radar className="h-4 w-4 text-wc-blue" />
            {confidenceLabel(match)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-600">
          {match.status}
        </span>
        <SourceBadge source={source} />
      </div>
    </Link>
  );
}
