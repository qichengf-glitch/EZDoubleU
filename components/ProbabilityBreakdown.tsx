import type { AppProbability } from "@/lib/dataNormalizers";
import { formatPercent } from "@/lib/modelUtils";

type BreakdownEntry = {
  label: string;
  probability?: AppProbability;
  accent: string;
};

export function ProbabilityBreakdown({
  entries,
}: {
  entries: BreakdownEntry[];
}) {
  return (
    <div className="panel p-5">
      <p className="eyebrow">Probability Breakdown</p>
      <div className="mt-4 space-y-4">
        {entries.map((entry) => (
          <div key={entry.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-slate-900">{entry.label}</h3>
              <span className={`rounded-full px-2 py-1 text-xs ${entry.accent}`}>Signal layer</span>
            </div>
            {entry.probability ? (
              <div className="mt-3 grid grid-cols-3 gap-3 text-sm text-slate-700">
                <div>{formatPercent(entry.probability.homeWin)}</div>
                <div>{formatPercent(entry.probability.draw)}</div>
                <div>{formatPercent(entry.probability.awayWin)}</div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Unavailable for this fixture.</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
