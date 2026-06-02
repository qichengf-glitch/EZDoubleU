import Link from "next/link";

import type { AppPlayerImpact } from "@/lib/dataNormalizers";

const MODEL_BADGE: Record<string, { label: string; cls: string }> = {
  "v1-data-driven": { label: "v1 data-driven", cls: "bg-emerald-100 text-emerald-700" },
  "lineup-only-estimate": { label: "lineup-only estimate", cls: "bg-amber-100 text-amber-700" },
  "fallback-demo": { label: "fallback demo", cls: "bg-slate-100 text-slate-500" },
};

const CONFIDENCE_CLS: Record<string, string> = {
  High: "text-emerald-600",
  Medium: "text-amber-600",
  Low: "text-rose-500",
};

export function PlayerImpactTable({ players }: { players: AppPlayerImpact[] }) {
  const starters = players.filter((p) => p.isStarter);
  const subs = players.filter((p) => !p.isStarter);
  const display = starters.length > 0 ? [...starters, ...subs] : players;

  // Determine dominant model version for header badge
  const versions = display.map((p) => p.modelVersion);
  const dominantVersion =
    versions.includes("v1-data-driven")
      ? "v1-data-driven"
      : versions.includes("lineup-only-estimate")
        ? "lineup-only-estimate"
        : "fallback-demo";
  const badge = MODEL_BADGE[dominantVersion] ?? MODEL_BADGE["fallback-demo"];

  return (
    <div className="panel overflow-hidden">
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="eyebrow">Player Impact Model</p>
          <span className={`inline-block rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${badge.cls}`}>
            {badge.label}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Estimated from lineup role, season production, position weight, and team expected goals.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-5 py-3 font-medium">Player</th>
              <th className="px-5 py-3 font-medium">Team</th>
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-5 py-3 font-medium">Impact</th>
              <th className="px-5 py-3 font-medium">Goal %</th>
              <th className="px-5 py-3 font-medium">Assist %</th>
              <th className="px-5 py-3 font-medium">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-700">
            {display.map((player) => (
              <tr key={player.id} className="hover:bg-slate-50">
                <td className="px-5 py-4">
                  <Link href={`/players/${player.id}`} className="font-medium text-slate-900 hover:text-wc-blue">
                    {player.name}
                  </Link>
                </td>
                <td className="px-5 py-4">{player.team}</td>
                <td className="px-5 py-4">
                  <span className={`text-xs ${player.isStarter ? "text-slate-600" : "text-slate-400"}`}>
                    {player.isStarter ? "Starter" : "Sub"}
                  </span>
                </td>
                <td className="px-5 py-4">{player.impactScore.toFixed(1)}</td>
                <td className="px-5 py-4">{Math.round(player.goalProbability * 100)}%</td>
                <td className="px-5 py-4">{Math.round(player.assistProbability * 100)}%</td>
                <td className={`px-5 py-4 text-xs font-medium ${CONFIDENCE_CLS[player.confidenceLabel] ?? ""}`}>
                  {player.confidenceLabel}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
