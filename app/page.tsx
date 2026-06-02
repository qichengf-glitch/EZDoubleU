"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { CommandCenterPanel } from "@/components/CommandCenterPanel";
import { CountryFlag } from "@/components/CountryFlag";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { SourceBadge } from "@/components/SourceBadge";
import type { AppGroupStanding, AppMatch, AppTeam } from "@/lib/dataNormalizers";
import { getFifaCodeByCountryName } from "@/lib/countryMapping";
import { useLiveAwareRefresh } from "@/hooks/useLiveAwareRefresh";
import { getFallbackElitePlayers } from "@/lib/fallbackData";
import { formatPercent } from "@/lib/modelUtils";

type FixturesResponse = {
  source: "api-football" | "fallback";
  data: AppMatch[];
  error?: string;
};

type DualFixturesState = {
  worldCup: FixturesResponse;
  friendlies: FixturesResponse;
};

type GroupStandingsResponse = {
  source: "api-football" | "fallback";
  data: AppGroupStanding[];
  error?: string;
};

function getTeamCode(team: AppTeam) {
  return (team.code ?? getFifaCodeByCountryName(team.name) ?? getFifaCodeByCountryName(team.country ?? "") ?? team.name.slice(0, 3)).toUpperCase();
}

function getStatusText(match: AppMatch) {
  if (match.status === "live") {
    return `Live ${match.minute ?? 0}'`;
  }

  if (match.status === "finished") {
    return "Finished";
  }

  return new Date(match.kickoffTime).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getProjectedScore(match: AppMatch) {
  return match.topScores?.[0]?.score ?? "Pending";
}

function getFavoredOutcome(match: AppMatch) {
  const homeWin = match.probabilities?.homeWin ?? 0;
  const awayWin = match.probabilities?.awayWin ?? 0;

  if (homeWin >= awayWin) {
    return {
      team: match.homeTeam.name,
      probability: homeWin,
    };
  }

  return {
    team: match.awayTeam.name,
    probability: awayWin,
  };
}

function getFeaturedMatch(matches: AppMatch[]) {
  const sortedLive = matches
    .filter((match) => match.status === "live")
    .sort((left, right) => (right.minute ?? 0) - (left.minute ?? 0));

  if (sortedLive.length) {
    return sortedLive[0];
  }

  return [...matches].sort((left, right) => {
    const leftMax = Math.max(left.probabilities?.homeWin ?? 0, left.probabilities?.awayWin ?? 0);
    const rightMax = Math.max(right.probabilities?.homeWin ?? 0, right.probabilities?.awayWin ?? 0);
    return rightMax - leftMax;
  })[0];
}

function sortMatchesForBoard(matches: AppMatch[]) {
  return [...matches].sort((left, right) => {
    if (left.status === "live" && right.status !== "live") return -1;
    if (left.status !== "live" && right.status === "live") return 1;
    if (left.status === "live" && right.status === "live") {
      return (right.minute ?? 0) - (left.minute ?? 0);
    }
    return new Date(left.kickoffTime).getTime() - new Date(right.kickoffTime).getTime();
  });
}

function sortMatchesByWindow(matches: AppMatch[]) {
  const statusOrder = { live: 0, scheduled: 1, finished: 2 } as const;

  return [...matches].sort((left, right) => {
    if (statusOrder[left.status] !== statusOrder[right.status]) {
      return statusOrder[left.status] - statusOrder[right.status];
    }

    return new Date(left.kickoffTime).getTime() - new Date(right.kickoffTime).getTime();
  });
}

function groupMatchesByDate(matches: AppMatch[]) {
  return matches.reduce<Record<string, AppMatch[]>>((groups, match) => {
    const key = new Date(match.kickoffTime).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(match);
    return groups;
  }, {});
}

function getFriendlyTableStatus(match: AppMatch) {
  if (match.status === "live") {
    return {
      label: "LIVE",
      tone: "text-rose-600",
    };
  }

  if (match.status === "finished") {
    return {
      label: "FT",
      tone: "text-slate-500",
    };
  }

  return {
    label: new Date(match.kickoffTime).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    }),
    tone: "text-slate-700",
  };
}

function getFriendlyMatchLabel(match: AppMatch) {
  if (typeof match.homeScore === "number" && typeof match.awayScore === "number") {
    return `${match.homeTeam.name} ${match.homeScore} - ${match.awayScore} ${match.awayTeam.name}`;
  }

  return `${match.homeTeam.name} v ${match.awayTeam.name}`;
}

function ModelGapRow({ match }: { match: AppMatch }) {
  const homeGap = Math.abs((match.modelProbabilities?.homeWin ?? 0) - (match.marketProbabilities?.homeWin ?? 0));
  const drawGap = Math.abs((match.modelProbabilities?.draw ?? 0) - (match.marketProbabilities?.draw ?? 0));
  const awayGap = Math.abs((match.modelProbabilities?.awayWin ?? 0) - (match.marketProbabilities?.awayWin ?? 0));
  const gap = Math.max(homeGap, drawGap, awayGap);
  const favored = getFavoredOutcome(match);

  return (
    <Link
      href={`/matches/${match.id}`}
      className="block border-b border-slate-200 px-4 py-4 transition last:border-b-0 hover:bg-slate-50"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-slate-950">
            {match.homeTeam.name} vs {match.awayTeam.name}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Model vs Market Gap {formatPercent(gap)} · {favored.team} win probability {formatPercent(favored.probability)}
          </p>
        </div>
        <span className="shrink-0 text-xs uppercase tracking-[0.2em]" style={{ color: "var(--wc-blue)" }}>
          {match.status}
        </span>
      </div>
    </Link>
  );
}

function UpcomingMatchRow({ match, source }: { match: AppMatch; source: "api-football" | "fallback" }) {
  const favored = getFavoredOutcome(match);

  return (
    <Link
      href={`/matches/${match.id}`}
      className="block border-b border-slate-200 px-4 py-4 transition last:border-b-0 hover:bg-slate-50"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 font-semibold text-slate-950">
              <CountryFlag
                country={match.homeTeam.country ?? match.homeTeam.name}
                code={match.homeTeam.code}
                flagEmoji={match.homeTeam.flagEmoji}
                logo={match.homeTeam.logo}
                className="text-lg"
              />
              <span>{getTeamCode(match.homeTeam)}</span>
            </div>
            <span className="text-slate-400">vs</span>
            <div className="flex items-center gap-2 font-semibold text-slate-950">
              <CountryFlag
                country={match.awayTeam.country ?? match.awayTeam.name}
                code={match.awayTeam.code}
                flagEmoji={match.awayTeam.flagEmoji}
                logo={match.awayTeam.logo}
                className="text-lg"
              />
              <span>{getTeamCode(match.awayTeam)}</span>
            </div>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {match.stage ?? "Fixture"} · {match.venue ?? "Venue pending"} · {getStatusText(match)}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Projected Score {getProjectedScore(match)} · {favored.team} win probability {formatPercent(favored.probability)}
          </p>
        </div>
        <SourceBadge source={source} className="shrink-0" />
      </div>
    </Link>
  );
}

function GroupStandingsPanel({
  groups,
  source,
  error,
}: {
  groups: AppGroupStanding[];
  source: "api-football" | "fallback";
  error?: string;
}) {
  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-gradient-to-r from-blue-50 via-white to-emerald-50 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.32em] text-slate-500">World Cup Groups</p>
            <h2 className="mt-2 text-xl font-semibold text-slate-950">Group Standings</h2>
            <p className="mt-2 text-sm text-slate-600">
              All groups A-L. When live standings are unavailable, this panel falls back to the official group draw.
            </p>
          </div>
          <SourceBadge
            source={source}
            label={source === "api-football" ? "API-Football Standings" : "Official Group Fallback"}
          />
        </div>
      </div>

      {error ? <div className="border-b border-slate-200 bg-amber-50 px-5 py-3 text-sm text-amber-700">{error}</div> : null}

      <div className="max-h-[calc(16rem*3)] overflow-y-auto px-4 py-4 sm:px-5">
        <div className="grid gap-4 xl:grid-cols-2">
          {groups.map((group) => (
            <section key={group.group} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              <div className="border-b border-slate-200 bg-white px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-950">{group.group}</h3>
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-500">{group.teams.length} teams</span>
                </div>
              </div>

              <div className="grid grid-cols-[1.5rem_minmax(5rem,1fr)_repeat(6,minmax(1.75rem,2.25rem))] gap-x-2 gap-y-1 border-b border-slate-200 bg-slate-100/70 px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
                <span className="tabular-nums">#</span>
                <span className="min-w-0 truncate">Team</span>
                <span className="text-right tabular-nums">P</span>
                <span className="text-right tabular-nums">W</span>
                <span className="text-right tabular-nums">D</span>
                <span className="text-right tabular-nums">L</span>
                <span className="text-right tabular-nums">GD</span>
                <span className="text-right tabular-nums">Pts</span>
              </div>

              <div>
                {group.teams.map((entry) => (
                  <div
                    key={`${group.group}-${entry.team.id}`}
                    className="grid grid-cols-[1.5rem_minmax(5rem,1fr)_repeat(6,minmax(1.75rem,2.25rem))] gap-x-2 gap-y-1 border-b border-slate-200 px-4 py-3 text-sm last:border-b-0"
                  >
                    <span className="font-semibold text-slate-500">{entry.rank}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <CountryFlag country={entry.team.country ?? entry.team.name} code={entry.team.code} className="text-base" />
                        <span className="truncate font-medium text-slate-950">{entry.team.name}</span>
                      </div>
                    </div>
                    <span className="text-right text-slate-600">{entry.played}</span>
                    <span className="text-right text-slate-600">{entry.won}</span>
                    <span className="text-right text-slate-600">{entry.drawn}</span>
                    <span className="text-right text-slate-600">{entry.lost}</span>
                    <span className="text-right text-slate-600">{entry.goalDifference}</span>
                    <span className="text-right font-semibold text-slate-950">{entry.points}</span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function CompetitionSchedulePanel({
  title,
  description,
  logoSrc,
  logoAlt,
  matches,
  source,
  sourceLabel,
  emptyDescription,
}: {
  title: string;
  description: string;
  logoSrc: string;
  logoAlt: string;
  matches: AppMatch[];
  source: "api-football" | "fallback";
  sourceLabel: string;
  emptyDescription: string;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
      <div className="shrink-0 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-white px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              <Image src={logoSrc} alt={logoAlt} width={44} height={44} className="h-full w-full object-contain" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-950">{title}</h2>
              <p className="mt-2 text-sm text-slate-600">{description}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <SourceBadge source={source} label={sourceLabel} />
            <p className="text-xs text-slate-500">{matches.length} matches</p>
          </div>
        </div>
      </div>

      {matches.length ? (
        <div className="max-h-[calc(5.75rem*8)] overflow-y-auto overscroll-contain">
          {matches.map((match) => (
            <UpcomingMatchRow key={match.id} match={match} source={source} />
          ))}
        </div>
      ) : (
        <div className="p-5">
          <EmptyState title={`No ${title} fixtures`} description={emptyDescription} />
        </div>
      )}
    </div>
  );
}

function FriendlySchedulePanel({
  title,
  description,
  logoSrc,
  logoAlt,
  matches,
  source,
  sourceLabel,
  emptyDescription,
}: {
  title: string;
  description: string;
  logoSrc: string;
  logoAlt: string;
  matches: AppMatch[];
  source: "api-football" | "fallback";
  sourceLabel: string;
  emptyDescription: string;
}) {
  const grouped = groupMatchesByDate(matches);
  const sections = Object.entries(grouped);

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-white px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              <Image src={logoSrc} alt={logoAlt} width={44} height={44} className="h-full w-full object-contain" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-950">{title}</h2>
              <p className="mt-2 text-sm text-slate-600">{description}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <SourceBadge source={source} label={sourceLabel} />
            <p className="text-xs text-slate-500">{matches.length} matches</p>
          </div>
        </div>
      </div>

      {matches.length ? (
        <div className="max-h-[42rem] overflow-y-auto">
          {sections.map(([dateLabel, dayMatches]) => (
            <section key={dateLabel} className="border-b border-slate-200 last:border-b-0">
              <div className="bg-slate-50 px-4 py-3 sm:px-5">
                <h3 className="text-lg font-semibold text-slate-950">{dateLabel}</h3>
              </div>

              <div className="hidden grid-cols-[minmax(0,1.2fr)_8rem_minmax(0,1.1fr)_8rem] gap-4 border-b border-slate-200 px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-slate-500 md:grid sm:px-5">
                <span>Match</span>
                <span>Time</span>
                <span>Location</span>
                <span>Status</span>
              </div>

              <div>
                {dayMatches.map((match) => {
                  const status = getFriendlyTableStatus(match);

                  return (
                    <Link
                      key={match.id}
                      href={`/matches/${match.id}`}
                      className="block border-b border-slate-200 px-4 py-3 transition last:border-b-0 hover:bg-slate-50 sm:px-5"
                    >
                      <div className="grid gap-3 md:grid-cols-[minmax(0,1.2fr)_8rem_minmax(0,1.1fr)_8rem] md:items-center">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-950">
                            <CountryFlag
                              country={match.homeTeam.country ?? match.homeTeam.name}
                              code={match.homeTeam.code}
                              flagEmoji={match.homeTeam.flagEmoji}
                              logo={match.homeTeam.logo}
                              className="text-base"
                            />
                            <span className="truncate">{match.homeTeam.name}</span>
                            <span className="text-slate-400">v</span>
                            <CountryFlag
                              country={match.awayTeam.country ?? match.awayTeam.name}
                              code={match.awayTeam.code}
                              flagEmoji={match.awayTeam.flagEmoji}
                              logo={match.awayTeam.logo}
                              className="text-base"
                            />
                            <span className="truncate">{match.awayTeam.name}</span>
                          </div>
                          <p className="mt-1 text-sm text-slate-500 md:hidden">{getFriendlyMatchLabel(match)}</p>
                        </div>

                        <div className="text-sm text-slate-700">{status.label}</div>
                        <div className="text-sm text-slate-600">{match.venue ?? "Venue pending"}</div>
                        <div className={`text-sm font-semibold ${status.tone}`}>
                          {match.status === "live" ? "Live" : match.status === "finished" ? "Finished" : match.stage ?? "Scheduled"}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="p-5">
          <EmptyState title={`No ${title} fixtures`} description={emptyDescription} />
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const [data, setData] = useState<DualFixturesState | null>(null);
  const [standings, setStandings] = useState<GroupStandingsResponse | null>(null);
  const [error, setError] = useState(false);

  const loadFixtures = useCallback(async () => {
    try {
      const [worldCupResponse, friendliesResponse, standingsResponse] = await Promise.all([
        fetch("/api/api-football/fixtures?competition=world-cup", { cache: "no-store" }),
        fetch("/api/api-football/fixtures?competition=friendlies", { cache: "no-store" }),
        fetch("/api/api-football/standings", { cache: "no-store" }),
      ]);

      const [worldCup, friendlies, standingsPayload] = (await Promise.all([
        worldCupResponse.json(),
        friendliesResponse.json(),
        standingsResponse.json(),
      ])) as [FixturesResponse, FixturesResponse, GroupStandingsResponse];

      setData({ worldCup, friendlies });
      setStandings(standingsPayload);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void loadFixtures();
  }, [loadFixtures]);

  const matchesForPolling = data
    ? [...data.worldCup.data, ...data.friendlies.data]
    : [];

  useLiveAwareRefresh(loadFixtures, matchesForPolling, { enabled: Boolean(data) && !error });

  if (error) {
    return <ErrorState />;
  }

  if (!data || !standings) {
    return <LoadingState />;
  }

  const worldCupMatches = sortMatchesByWindow(data.worldCup.data);
  const friendlyMatches = sortMatchesByWindow(data.friendlies.data);
  const allMatches = sortMatchesForBoard([...worldCupMatches, ...friendlyMatches]);

  if (!allMatches.length) {
    return (
      <EmptyState
        title="No API fixtures available"
        description={
          data.worldCup.error ??
          data.friendlies.error ??
          "API-Football did not return World Cup or international friendly fixtures."
        }
      />
    );
  }

  const featuredMatch = getFeaturedMatch(worldCupMatches.length ? worldCupMatches : allMatches);
  const liveBoard = allMatches.slice(0, 4);
  const scoringLeaders = getFallbackElitePlayers();
  const combinedSource =
    data.worldCup.source === "api-football" || data.friendlies.source === "api-football"
      ? "api-football"
      : "fallback";
  const sourceLabel = combinedSource === "api-football" ? "API-Football Live Data" : "API Unavailable";

  return (
    <div className="space-y-8">
      <CommandCenterPanel
        source={combinedSource}
        sourceLabel={sourceLabel}
        liveBoard={liveBoard}
        featuredMatch={featuredMatch}
        scoringLeaders={scoringLeaders}
      />

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <CompetitionSchedulePanel
          title="2026 FIFA World Cup Schedule"
          description="Dedicated World Cup fixture window. This stays separate from friendly test data."
          logoSrc="/2026-fifa-world-cup-emblem.svg"
          logoAlt="2026 FIFA World Cup emblem"
          matches={worldCupMatches}
          source={data.worldCup.source}
          sourceLabel={
            data.worldCup.source === "api-football"
              ? "API-Football Live Data"
              : worldCupMatches.length
                ? "Demo schedule"
                : "World Cup unavailable"
          }
          emptyDescription={data.worldCup.error ?? "API-Football has not returned World Cup fixtures for this window yet."}
        />
        <GroupStandingsPanel groups={standings.data} source={standings.source} error={standings.error} />
      </section>

      <section>
        <FriendlySchedulePanel
          title="FIFA International Friendly"
          description="Warm-up and international friendly matches used to test live states, detail pages, and analytics modules before the World Cup starts."
          logoSrc="/fifa-flag.svg"
          logoAlt="FIFA flag"
          matches={friendlyMatches}
          source={data.friendlies.source}
          sourceLabel={data.friendlies.source === "api-football" ? "API-Football Live Data" : "Friendlies unavailable"}
          emptyDescription={data.friendlies.error ?? "API-Football did not return friendly fixtures for the current search."}
        />
      </section>

      <section className="grid gap-6">
        <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-gradient-to-r from-rose-50 to-white px-4 py-4 sm:px-5">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.32em] text-slate-500">Model Disagreements</p>
            <h2 className="mt-2 text-xl font-semibold text-slate-950">Model vs Market Gap</h2>
          </div>
          <div>
            {[...allMatches]
              .filter((match) => match.modelProbabilities && match.marketProbabilities)
              .sort((left, right) => {
                const leftGap = Math.max(
                  Math.abs((left.modelProbabilities?.homeWin ?? 0) - (left.marketProbabilities?.homeWin ?? 0)),
                  Math.abs((left.modelProbabilities?.draw ?? 0) - (left.marketProbabilities?.draw ?? 0)),
                  Math.abs((left.modelProbabilities?.awayWin ?? 0) - (left.marketProbabilities?.awayWin ?? 0)),
                );
                const rightGap = Math.max(
                  Math.abs((right.modelProbabilities?.homeWin ?? 0) - (right.marketProbabilities?.homeWin ?? 0)),
                  Math.abs((right.modelProbabilities?.draw ?? 0) - (right.marketProbabilities?.draw ?? 0)),
                  Math.abs((right.modelProbabilities?.awayWin ?? 0) - (right.marketProbabilities?.awayWin ?? 0)),
                );
                return rightGap - leftGap;
              })
              .slice(0, 4)
              .map((match) => (
                <ModelGapRow key={match.id} match={match} />
              ))}
          </div>
        </div>
      </section>
    </div>
  );
}
