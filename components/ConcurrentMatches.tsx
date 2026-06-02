import Link from "next/link";

import type { AppMatch } from "@/lib/dataNormalizers";

export function ConcurrentMatches({ matches }: { matches: AppMatch[] }) {
  return (
    <div className="panel p-5">
      <p className="eyebrow">Concurrent Matches</p>
      <div className="mt-4 space-y-3">
        {matches.length ? (
          matches.map((match) => (
            <Link
              key={match.id}
              href={`/matches/${match.id}`}
              className="block rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-wc-blue/25 hover:bg-white"
            >
              <p className="font-medium text-slate-900">
                {match.homeTeam.name} vs {match.awayTeam.name}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {match.stage} • {new Date(match.kickoffTime).toLocaleString()}
              </p>
            </Link>
          ))
        ) : (
          <p className="text-sm text-slate-500">No parallel fixtures in the current data window.</p>
        )}
      </div>
    </div>
  );
}
