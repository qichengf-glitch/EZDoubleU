import { CountryFlag } from "@/components/CountryFlag";
import type { AppPlayerProfile } from "@/lib/dataNormalizers";
import { formatPercent } from "@/lib/modelUtils";

export function PlayerProfileCard({ player }: { player: AppPlayerProfile }) {
  return (
    <div className="panel overflow-hidden">
      <div className="border-b border-slate-200 bg-gradient-to-r from-wc-blue/8 via-white to-wc-red/8 px-5 py-5">
        <div className="flex flex-wrap items-center gap-3">
          <CountryFlag country={player.country} />
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{player.name}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {player.team} • {player.club} • {player.position}
            </p>
          </div>
        </div>
      </div>
      <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">Goal probability</p>
          <p className="mt-2 text-2xl font-semibold text-wc-red">{formatPercent(player.goalProbability)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">Assist probability</p>
          <p className="mt-2 text-2xl font-semibold text-wc-blue">{formatPercent(player.assistProbability)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">Impact score</p>
          <p className="mt-2 text-2xl font-semibold text-wc-green">{player.impactScore.toFixed(1)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-600">Form index</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{player.formIndex}</p>
        </div>
      </div>
    </div>
  );
}
