"use client";

import { useState } from "react";

import { CountryFlag } from "@/components/CountryFlag";
import type { AppLineupPlayer, AppLineupTeam } from "@/lib/dataNormalizers";

type PitchPlayer = {
  player: AppLineupPlayer;
  row: number;
  col: number;
  rowOrder: number;
  rowSize: number;
};

function minuteLabel(player: AppLineupPlayer) {
  if (player.onMinute !== undefined && player.offMinute !== undefined) {
    return `${player.onMinute}' on · ${player.offMinute}' off`;
  }

  if (player.onMinute !== undefined) {
    return `${player.onMinute}' on`;
  }

  if (player.offMinute !== undefined) {
    return `${player.offMinute}' off`;
  }

  return null;
}

function parseGrid(grid?: string) {
  if (!grid) {
    return null;
  }

  const [row, col] = grid.split(":").map((value) => Number.parseInt(value, 10));
  if (!Number.isFinite(row) || !Number.isFinite(col)) {
    return null;
  }

  return { row, col };
}

function buildPitchPlayers(starters: AppLineupPlayer[]) {
  const withGrid = starters
    .map((player, index) => ({
      player,
      grid: parseGrid(player.grid),
      index,
    }))
    .filter((entry) => entry.grid);

  if (!withGrid.length) {
    return starters.map((player, index) => ({
      player,
      row: Math.min(5, Math.floor(index / 3) + 1),
      col: (index % 3) + 1,
      rowOrder: index % 3,
      rowSize: 3,
    }));
  }

  const rowGroups = new Map<number, typeof withGrid>();

  withGrid.forEach((entry) => {
    const row = entry.grid!.row;
    if (!rowGroups.has(row)) {
      rowGroups.set(row, []);
    }
    rowGroups.get(row)!.push(entry);
  });

  return Array.from(rowGroups.entries())
    .sort((left, right) => left[0] - right[0])
    .flatMap(([row, entries]) =>
      entries
        .sort((left, right) => left.grid!.col - right.grid!.col)
        .map((entry, rowOrder) => ({
          player: entry.player,
          row,
          col: entry.grid!.col,
          rowOrder,
          rowSize: entries.length,
        })),
    );
}

function FormationPitch({ lineup }: { lineup: AppLineupTeam }) {
  const pitchPlayers = buildPitchPlayers(lineup.starters);
  const rowCount = Math.max(1, ...pitchPlayers.map((entry) => entry.row));

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">Formation Pitch</p>
        {lineup.formation ? (
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
            {lineup.formation}
          </span>
        ) : null}
      </div>

      <div className="mt-3 overflow-hidden rounded-[1.4rem] border border-emerald-700/20 bg-[linear-gradient(180deg,#3aa33c_0%,#2f912f_100%)] p-4 shadow-inner">
        <div className="relative aspect-[5/7] rounded-[1.1rem] border-2 border-white/80">
          <div className="absolute inset-x-[14%] top-[8%] h-[14%] rounded-b-[1.5rem] border-2 border-t-0 border-white/70" />
          <div className="absolute inset-x-[26%] top-0 h-[7%] border-x-2 border-b-2 border-white/70" />
          <div className="absolute inset-x-[14%] bottom-[8%] h-[14%] rounded-t-[1.5rem] border-2 border-b-0 border-white/70" />
          <div className="absolute inset-x-[26%] bottom-0 h-[7%] border-x-2 border-t-2 border-white/70" />
          <div className="absolute left-1/2 top-1/2 h-[1px] w-full -translate-x-1/2 -translate-y-1/2 bg-white/70" />
          <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/70" />
          <div className="absolute left-1/2 top-[12%] h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white/80" />
          <div className="absolute left-1/2 bottom-[12%] h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white/80" />

          {pitchPlayers.map((entry) => {
            const top = rowCount === 1 ? 50 : 12 + ((entry.row - 1) / (rowCount - 1)) * 76;
            const left = ((entry.rowOrder + 1) / (entry.rowSize + 1)) * 100;

            return (
              <div
                key={`pitch-${entry.player.id}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
                style={{ top: `${top}%`, left: `${left}%` }}
              >
                <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-[0.68rem] font-bold text-white shadow-md ring-2 ring-white/50">
                  {entry.player.number ?? "•"}
                </div>
                <p className="mt-1 max-w-[5.5rem] truncate text-[0.62rem] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                  {entry.player.name}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PlayerRow({ player, bench = false }: { player: AppLineupPlayer; bench?: boolean }) {
  const label = minuteLabel(player);

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-950">
          {player.number !== undefined ? `${player.number} ` : ""}
          {player.name}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {[player.position, bench ? "Bench" : "Starter"].filter(Boolean).join(" · ")}
        </p>
      </div>
      {label ? (
        <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[0.68rem] font-semibold text-slate-600 shadow-sm">
          {label}
        </span>
      ) : null}
    </div>
  );
}

function TeamLineupCard({ lineup }: { lineup: AppLineupTeam }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <CountryFlag
            country={lineup.team.country ?? lineup.team.name}
            code={lineup.team.code}
            flagEmoji={lineup.team.flagEmoji}
            logo={lineup.team.logo}
            className="text-base"
          />
          <div>
            <p className="text-base font-semibold text-slate-950">{lineup.team.name}</p>
            <p className="text-xs text-slate-500">
              {[lineup.formation, lineup.coach ? `Coach: ${lineup.coach}` : null].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <FormationPitch lineup={lineup} />

        <div>
          <p className="eyebrow">Bench</p>
          <div className="mt-2 space-y-2">
            {lineup.substitutes.map((player) => (
              <PlayerRow key={`sub-${player.id}`} player={player} bench />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LineupsPanel({ lineups }: { lineups: AppLineupTeam[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!lineups.length) {
    return (
      <div className="panel p-5">
        <p className="eyebrow">Match Lineups</p>
        <p className="mt-3 text-sm text-slate-600">Lineup data is unavailable for this fixture.</p>
      </div>
    );
  }

  const activeLineup = lineups[activeIndex] ?? lineups[0];

  return (
    <div className="panel p-5">
      <p className="eyebrow">Match Lineups</p>
      <div className="mt-4">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-1 shadow-sm">
          {lineups.map((lineup, index) => {
            const isActive = index === activeIndex;

            return (
              <button
                key={lineup.team.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <CountryFlag
                  country={lineup.team.country ?? lineup.team.name}
                  code={lineup.team.code}
                  flagEmoji={lineup.team.flagEmoji}
                  logo={lineup.team.logo}
                  className="text-sm"
                />
                <span>{lineup.team.name}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <TeamLineupCard lineup={activeLineup} />
        </div>
      </div>
    </div>
  );
}
