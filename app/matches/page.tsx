"use client";

import { useCallback, useEffect, useState } from "react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { MatchCard } from "@/components/MatchCard";
import { useLiveAwareRefresh } from "@/hooks/useLiveAwareRefresh";
import type { AppMatch } from "@/lib/dataNormalizers";

type Filter = "all" | "live" | "scheduled" | "finished" | "high-confidence";

type FixturesResponse = {
  source: "api-football" | "fallback";
  data: AppMatch[];
  error?: string;
};

type DualFixturesState = {
  worldCup: FixturesResponse;
  friendlies: FixturesResponse;
};

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "scheduled", label: "Scheduled" },
  { value: "finished", label: "Finished" },
  { value: "high-confidence", label: "High Confidence" },
];

function sortMatches(matches: AppMatch[]) {
  const statusOrder = { live: 0, scheduled: 1, finished: 2 } as const;

  return [...matches].sort((left, right) => {
    if (statusOrder[left.status] !== statusOrder[right.status]) {
      return statusOrder[left.status] - statusOrder[right.status];
    }

    return new Date(left.kickoffTime).getTime() - new Date(right.kickoffTime).getTime();
  });
}

function filterMatches(matches: AppMatch[], filter: Filter) {
  return matches.filter((match) => {
    if (filter === "all") return true;
    if (filter === "high-confidence") {
      const maxProbability = match.probabilities
        ? Math.max(match.probabilities.homeWin, match.probabilities.draw, match.probabilities.awayWin)
        : 0;
      return maxProbability >= 0.55;
    }
    return match.status === filter;
  });
}

function MatchRegion({
  eyebrow,
  title,
  description,
  matches,
  source,
  emptyDescription,
}: {
  eyebrow: string;
  title: string;
  description: string;
  matches: AppMatch[];
  source: "api-football" | "fallback";
  emptyDescription: string;
}) {
  return (
    <section className="space-y-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-semibold text-slate-900">{title}</h2>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
      </div>

      {matches.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} source={source} />
          ))}
        </div>
      ) : (
        <EmptyState title={`No ${title.toLowerCase()}`} description={emptyDescription} />
      )}
    </section>
  );
}

export default function MatchesPage() {
  const [data, setData] = useState<DualFixturesState | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const loadFixtures = useCallback(async () => {
    try {
      const [worldCupResponse, friendliesResponse] = await Promise.all([
        fetch("/api/api-football/fixtures?competition=world-cup", { cache: "no-store" }),
        fetch("/api/api-football/fixtures?competition=friendlies", { cache: "no-store" }),
      ]);

      const [worldCup, friendlies] = (await Promise.all([
        worldCupResponse.json(),
        friendliesResponse.json(),
      ])) as [FixturesResponse, FixturesResponse];

      setData({ worldCup, friendlies });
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

  if (!data) {
    return <LoadingState label="Loading World Cup and friendly fixtures..." />;
  }

  const worldCupMatches = filterMatches(sortMatches(data.worldCup.data), filter);
  const friendlyMatches = filterMatches(sortMatches(data.friendlies.data), filter);

  if (!worldCupMatches.length && !friendlyMatches.length && filter === "all") {
    return (
      <EmptyState
        title="No fixtures available"
        description={
          data.worldCup.error ??
          data.friendlies.error ??
          "API-Football did not return World Cup or international friendly fixtures."
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">Matches</p>
          <h1 className="mt-1 text-3xl font-semibold text-slate-900">World Cup and Friendly Windows</h1>
          <p className="mt-2 text-sm text-slate-600">
            World Cup fixtures stay isolated from international friendly test matches so you can validate both data paths clearly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                filter === item.value
                  ? "border-wc-blue/25 bg-wc-blue/8 text-wc-blue"
                  : "border-slate-200 bg-white text-slate-600 hover:border-wc-blue/20 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <MatchRegion
        eyebrow="World Cup"
        title="World Cup Fixtures"
        description="This region is reserved for World Cup competition data only."
        matches={worldCupMatches}
        source={data.worldCup.source}
        emptyDescription={data.worldCup.error ?? "No World Cup fixtures were returned for the current filter."}
      />

      <MatchRegion
        eyebrow="International Friendlies"
        title="Friendly Test Fixtures"
        description="Use these matches to test schedule views, live states, detail pages, and analytics modules before the tournament begins."
        matches={friendlyMatches}
        source={data.friendlies.source}
        emptyDescription={data.friendlies.error ?? "No international friendly fixtures were returned for the current filter."}
      />
    </div>
  );
}
