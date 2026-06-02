import { notFound } from "next/navigation";

import { PlayerProfileCard } from "@/components/PlayerProfileCard";
import { getFallbackPlayerById } from "@/lib/fallbackData";

export default async function PlayerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const player = getFallbackPlayerById(id);

  if (!player) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PlayerProfileCard player={player} />

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <p className="eyebrow">Availability</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-600">Age</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{player.age}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-600">Injury status</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{player.injuryStatus}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-600">Goals last season</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{player.goalsLastSeason}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-600">Assists last season</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{player.assistsLastSeason}</p>
            </div>
          </div>
        </div>

        <div className="panel p-5">
          <p className="eyebrow">Recent News Mock</p>
          <div className="mt-4 space-y-3">
            {player.recentNews.map((item) => (
              <div key={item} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                {item}
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-600">Minutes last season</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{player.minutesLastSeason}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
