import type { AppProbability } from "@/lib/dataNormalizers";
import { formatPercent } from "@/lib/modelUtils";

export function ProbabilityBar({ probability }: { probability: AppProbability }) {
  return (
    <div className="space-y-3">
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
        <div
          className="bg-wc-blue"
          style={{ width: `${probability.homeWin * 100}%` }}
          aria-label="Home win probability"
        />
        <div
          className="bg-wc-green"
          style={{ width: `${probability.draw * 100}%` }}
          aria-label="Draw probability"
        />
        <div
          className="bg-wc-red"
          style={{ width: `${probability.awayWin * 100}%` }}
          aria-label="Away win probability"
        />
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs text-slate-600">
        <div>
          <p className="text-slate-500">Home Win</p>
          <p className="mt-1 font-medium text-wc-blue">{formatPercent(probability.homeWin)}</p>
        </div>
        <div>
          <p className="text-slate-500">Draw</p>
          <p className="mt-1 font-medium text-wc-green">{formatPercent(probability.draw)}</p>
        </div>
        <div>
          <p className="text-slate-500">Away Win</p>
          <p className="mt-1 font-medium text-wc-red">{formatPercent(probability.awayWin)}</p>
        </div>
      </div>
    </div>
  );
}
