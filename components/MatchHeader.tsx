import { Clock3, MapPin, Timer } from "lucide-react";

import { CountryFlag } from "@/components/CountryFlag";
import { SourceBadge } from "@/components/SourceBadge";
import type { AppMatch } from "@/lib/dataNormalizers";

export function MatchHeader({
  match,
  source,
}: {
  match: AppMatch;
  source: "api-football" | "fallback";
}) {
  return (
    <div className="panel overflow-hidden">
      <div className="border-b border-slate-200 bg-gradient-to-r from-wc-blue/8 via-white to-wc-green/8 px-5 py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="eyebrow">{match.stage ?? "World Cup"}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-2xl font-semibold text-slate-900">
              <CountryFlag country={match.homeTeam.country ?? match.homeTeam.name} code={match.homeTeam.code} flagEmoji={match.homeTeam.flagEmoji} logo={match.homeTeam.logo} />
              <span>{match.homeTeam.name}</span>
              <span className="text-slate-400">vs</span>
              <CountryFlag country={match.awayTeam.country ?? match.awayTeam.name} code={match.awayTeam.code} flagEmoji={match.awayTeam.flagEmoji} logo={match.awayTeam.logo} />
              <span>{match.awayTeam.name}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-wc-blue" />
                {new Date(match.kickoffTime).toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-wc-green" />
                {match.venue ?? "Venue pending"}
              </span>
              <span className="inline-flex items-center gap-2">
                <Timer className="h-4 w-4 text-wc-red" />
                {match.status.toUpperCase()}
                {typeof match.minute === "number" ? ` • ${match.minute}'` : ""}
              </span>
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 text-center shadow-sm">
              <p className="text-sm text-slate-500">Score state</p>
              <p className="mt-2 text-4xl font-semibold text-slate-900">
                {match.homeScore ?? 0} - {match.awayScore ?? 0}
              </p>
            </div>
            <SourceBadge source={source} />
          </div>
        </div>
      </div>
    </div>
  );
}
