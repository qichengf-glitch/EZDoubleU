"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { SourceBadge } from "@/components/SourceBadge";
import type { AppMatch } from "@/lib/dataNormalizers";
import type { ApiFootballDebugResponse, LeagueCandidate } from "@/lib/apiFootballTypes";

const orderedCoverageFlags = [
  "fixtures",
  "events",
  "lineups",
  "statistics_fixtures",
  "statistics_players",
  "players",
  "injuries",
  "predictions",
  "odds",
];

const searchTerms = ["Friendly", "Friendlies", "World Cup"] as const;

type LeagueSearchState = ApiFootballDebugResponse & {
  search: string;
};

type FixturesResponse = {
  source: "api-football" | "fallback";
  data: AppMatch[];
  error?: string;
};

type FixtureInspectResponse = {
  source: "api-football" | "fallback";
  data: AppMatch;
  debug: {
    fixtureId: number;
    eventsCount: number;
    lineupsCount: number;
    statisticsCount: number;
    predictionsAvailable: boolean;
    oddsAvailable: boolean;
    playerStatsAvailable?: boolean;
    predictionBundle?: {
      confidenceLabel: string;
      warnings: string[];
      sportsApiStatus: string;
      marketStatus: string;
      poissonStatus: string;
      xgSource: string;
    };
  };
};

function WeightCard({
  title,
  value,
  detail,
  tone,
}: {
  title: string;
  value: string;
  detail: string;
  tone: "blue" | "green" | "rose";
}) {
  const toneMap = {
    blue: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-100" },
    green: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-100" },
    rose: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-100" },
  }[tone];

  return (
    <div className={`rounded-[1.25rem] border bg-white p-4 shadow-sm ${toneMap.border}`}>
      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-slate-500">{title}</p>
      <p className={`mt-3 text-3xl font-semibold ${toneMap.text}`}>{value}</p>
      <p className="mt-2 text-sm text-slate-500">{detail}</p>
      <div className={`mt-4 h-1 rounded-full ${toneMap.bg}`} />
    </div>
  );
}

function getMostRecentSeason(candidate: LeagueCandidate) {
  return [...candidate.seasons].sort((left, right) => right - left)[0];
}

function getFixtureStatus(match: AppMatch) {
  if (match.status === "live") {
    return `Live ${match.minute ?? 0}'`;
  }

  if (match.status === "finished") {
    return "Finished";
  }

  return new Date(match.kickoffTime).toLocaleString([], {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getScore(match: AppMatch) {
  if (typeof match.homeScore === "number" && typeof match.awayScore === "number") {
    return `${match.homeScore}-${match.awayScore}`;
  }

  return "Pending";
}

function CoverageFlagGrid({ candidate }: { candidate: LeagueCandidate }) {
  const available = new Set(candidate.coverageFlags);

  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {orderedCoverageFlags.map((flag) => {
        const active = available.has(flag);
        return (
          <div
            key={flag}
            className={`rounded-xl border px-3 py-2 text-xs uppercase tracking-[0.18em] ${
              active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-500"
            }`}
          >
            {flag}
          </div>
        );
      })}
    </div>
  );
}

export default function ModelLabPage() {
  const [searchResults, setSearchResults] = useState<Record<string, LeagueSearchState>>({});
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingFixturesKey, setLoadingFixturesKey] = useState<string | null>(null);
  const [fixturesByLeague, setFixturesByLeague] = useState<Record<string, FixturesResponse>>({});
  const [inspectingFixtureId, setInspectingFixtureId] = useState<string | null>(null);
  const [fixtureDebugById, setFixtureDebugById] = useState<Record<string, FixtureInspectResponse>>({});

  const loadLeagueSearches = useCallback(async () => {
    setLoading(true);

    try {
      const responses = await Promise.all(
        searchTerms.map(async (search) => {
          const response = await fetch(`/api/api-football/leagues?search=${encodeURIComponent(search)}`, {
            cache: "no-store",
          });
          const payload = (await response.json()) as ApiFootballDebugResponse;
          return [search, { ...payload, search }] as const;
        }),
      );

      setSearchResults(Object.fromEntries(responses));
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeagueSearches();
  }, [loadLeagueSearches]);

  const worldCupResult = searchResults["World Cup"];
  const aggregate = useMemo(() => {
    const values = Object.values(searchResults);
    return {
      configured: values.some((item) => item.configured),
      requestStatus: values.every((item) => item.requestStatus === "success")
        ? "success"
        : values.some((item) => item.requestStatus === "error")
          ? "error"
          : "empty",
      totalCandidates: values.reduce((count, item) => count + item.candidates.length, 0),
      error: values.find((item) => item.error)?.error,
      source: (values.some((item) => item.source === "api-football") ? "api-football" : "fallback") as
        | "api-football"
        | "fallback",
    };
  }, [searchResults]);

  const loadFixtures = useCallback(async (candidate: LeagueCandidate) => {
    const season = getMostRecentSeason(candidate);

    if (!season) {
      return;
    }

    const key = `${candidate.id}-${season}`;
    setLoadingFixturesKey(key);

    try {
      const response = await fetch(`/api/api-football/fixtures?league=${candidate.id}&season=${season}`, {
        cache: "no-store",
      });
      const payload = (await response.json()) as FixturesResponse;
      setFixturesByLeague((current) => ({
        ...current,
        [key]: payload,
      }));
    } finally {
      setLoadingFixturesKey(null);
    }
  }, []);

  const inspectFixture = useCallback(async (fixtureId: number | string) => {
    const key = String(fixtureId);
    setInspectingFixtureId(key);

    try {
      const response = await fetch(`/api/api-football/fixture/${fixtureId}`, { cache: "no-store" });
      const payload = (await response.json()) as FixtureInspectResponse;
      setFixtureDebugById((current) => ({
        ...current,
        [key]: payload,
      }));
    } finally {
      setInspectingFixtureId(null);
    }
  }, []);

  if (error) {
    return <ErrorState />;
  }

  if (loading) {
    return <LoadingState label="Loading model lab..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Model Lab</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-950">Blend logic and API diagnostics</h1>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <WeightCard title="Poisson Model" value="50%" detail="Base Poisson score engine weight." tone="blue" />
        <WeightCard title="Market Consensus" value="30%" detail="Aggregated no-vig bookmaker 1X2 odds." tone="rose" />
        <WeightCard title="Sports API" value="20%" detail="API-Football prediction percentages when present." tone="green" />
        <WeightCard title="Sentiment" value="0%" detail="Placeholder for future public-signal weighting." tone="blue" />
        <WeightCard title="Final AI Probability" value="100%" detail="Dynamically weighted blend of available sources." tone="green" />
      </div>

      <section className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="eyebrow">Prediction Source Stack</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">How each layer works</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {[
            {
              name: "Sports API Prediction",
              description: "Provided by API-Football predictions endpoint when available. Parses 3-way percentage breakdown (home/draw/away). If no percentage is present but a winner or advice is given, status is partial. Normalized to sum to 1.",
              confidence: "Up to 0.75",
              status: "Available / Partial / Unavailable",
            },
            {
              name: "Market Consensus",
              description: "Aggregated from all available bookmaker 1X2 odds after removing bookmaker margin (overround). Uses simple average of no-vig probabilities across all valid bookmakers found in the API-Football odds response.",
              confidence: "0.45–0.80 depending on bookmaker count",
              status: "Available / Partial / Unavailable",
            },
            {
              name: "Poisson Model",
              description: "Generated from expected goals using a Poisson score distribution. Builds a score probability matrix, derives win/draw/loss from score probabilities. xG is derived from API prediction goals, statistics, odds, or fallback.",
              confidence: "0.30–0.80 depending on xG source",
              status: "Available / Partial / Fallback",
            },
            {
              name: "Final Blended Probability",
              description: "Weighted blend of available sources. Base weights: Poisson 50%, Market 30%, Sports API 20%. Weights are scaled by source confidence and renormalized. If a source is unavailable its weight is redistributed to remaining sources.",
              confidence: "Composite",
              status: "Low / Medium / High confidence label",
            },
          ].map((layer) => (
            <div key={layer.name} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold text-slate-800">{layer.name}</p>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{layer.status}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{layer.description}</p>
              <p className="mt-1 text-xs text-slate-400">Confidence: {layer.confidence}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="eyebrow">Known Limitations</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">What this model cannot do</h2>
        </div>
        <ul className="divide-y divide-slate-100">
          {[
            "API-Football predictions may be unavailable for some fixtures.",
            "API-Football odds may not include many bookmakers for every match.",
            "Poisson model quality depends on expected goals input; fallback xG is an approximation.",
            "Player Impact Model v1 is deterministic and not trained ML. It uses season statistics and position weights.",
            "Low confidence estimates should not be interpreted as precise probabilities.",
            "Market consensus is limited when only one bookmaker is available.",
            "Player season stats require a successful API-Football /players request. Missing stats fall back to lineup-only estimates.",
          ].map((item) => (
            <li key={item} className="flex items-start gap-3 px-5 py-3 text-sm text-slate-600">
              <span className="mt-0.5 text-amber-400">⚠</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <p className="eyebrow">API-Football Connection</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Connection status and World Cup discovery</h2>
          </div>
          <div className="flex items-center gap-3">
            <SourceBadge source={aggregate.source} />
            <button
              type="button"
              onClick={() => void loadLeagueSearches()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 transition hover:bg-white"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh API Test
            </button>
          </div>
        </div>

        <div className="grid gap-4 border-b border-slate-200 px-5 py-5 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">API configured</p>
            <p className="mt-2 text-2xl font-semibold text-slate-950">{aggregate.configured ? "Yes" : "No"}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">/leagues request status</p>
            <p className="mt-2 text-2xl font-semibold text-slate-950">{aggregate.requestStatus}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">World Cup candidate leagues</p>
            <p className="mt-2 text-2xl font-semibold text-slate-950">{worldCupResult?.candidates.length ?? 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Debug output</p>
            <p className="mt-2 text-sm text-slate-600">{aggregate.error ?? "No API error reported."}</p>
          </div>
        </div>

        <div className="px-5 py-5">
          <div>
            <p className="eyebrow">API-Football League Discovery</p>
            <h3 className="mt-1 text-lg font-semibold text-slate-950">World Cup candidate leagues</h3>
          </div>

          {worldCupResult?.candidates.length ? (
            <div className="mt-4 space-y-4">
              {worldCupResult.candidates.map((candidate) => (
                <div key={`world-cup-${candidate.id}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm uppercase tracking-[0.22em] text-slate-500">League ID</p>
                      <p className="mt-1 text-xl font-semibold text-slate-950">{candidate.id}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-950">{candidate.name}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        {candidate.country} · {candidate.type} · Seasons {candidate.seasons.join(", ")}
                      </p>
                    </div>
                  </div>
                  <CoverageFlagGrid candidate={candidate} />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              No World Cup candidates were returned from `/api/api-football/leagues`.
            </div>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="eyebrow">Friendlies Coverage Debug</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">International warm-up and friendly coverage check</h2>
          <p className="mt-2 text-sm text-slate-600">
            Search probes: Friendly, Friendlies, and World Cup. Load a league to inspect real fixture availability and
            secondary coverage depth.
          </p>
        </div>

        <div className="space-y-6 px-5 py-5">
          {searchTerms.map((search) => {
            const result = searchResults[search];

            return (
              <section key={search} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-slate-500">League Search</p>
                    <h3 className="mt-1 text-lg font-semibold text-slate-950">{search}</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {result?.candidates.length ?? 0} candidate leagues · status {result?.requestStatus ?? "unknown"}
                    </p>
                  </div>
                  <SourceBadge source={result?.source ?? "fallback"} />
                </div>

                {result?.error ? (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {result.error}
                  </div>
                ) : null}

                {result?.candidates.length ? (
                  <div className="mt-4 space-y-4">
                    {result.candidates.map((candidate) => {
                      const season = getMostRecentSeason(candidate);
                      const fixturesKey = season ? `${candidate.id}-${season}` : String(candidate.id);
                      const fixturesResponse = fixturesByLeague[fixturesKey];

                      return (
                        <div key={`${search}-${candidate.id}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <p className="text-sm uppercase tracking-[0.22em] text-slate-500">League ID</p>
                              <p className="mt-1 text-xl font-semibold text-slate-950">{candidate.id}</p>
                              <p className="mt-2 text-sm text-slate-600">
                                {candidate.name} · {candidate.country} · {candidate.type}
                              </p>
                              <p className="mt-1 text-sm text-slate-500">Seasons: {candidate.seasons.join(", ")}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void loadFixtures(candidate)}
                              disabled={!season || loadingFixturesKey === fixturesKey}
                              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {loadingFixturesKey === fixturesKey ? "Loading..." : "Load Fixtures"}
                            </button>
                          </div>

                          <CoverageFlagGrid candidate={candidate} />

                          {fixturesResponse ? (
                            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-slate-500">Fixtures</p>
                                  <p className="mt-1 text-sm text-slate-600">
                                    League {candidate.id} · Season {season} · {fixturesResponse.data.length} fixtures
                                  </p>
                                </div>
                                <SourceBadge source={fixturesResponse.source} />
                              </div>

                              {fixturesResponse.error ? (
                                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                                  {fixturesResponse.error}
                                </div>
                              ) : null}

                              {fixturesResponse.data.length ? (
                                <div className="mt-4 space-y-3">
                                  {fixturesResponse.data.map((fixture) => {
                                    const inspectResponse = fixtureDebugById[String(fixture.id)];

                                    return (
                                      <div key={fixture.id} className="rounded-xl border border-slate-200 bg-white p-4">
                                        <div className="flex flex-wrap items-start justify-between gap-4">
                                          <div>
                                            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">Fixture ID</p>
                                            <p className="mt-1 text-lg font-semibold text-slate-950">{fixture.id}</p>
                                            <p className="mt-2 text-sm text-slate-700">
                                              {fixture.homeTeam.name} vs {fixture.awayTeam.name}
                                            </p>
                                            <p className="mt-1 text-sm text-slate-500">
                                              {new Date(fixture.kickoffTime).toLocaleString()} · {getFixtureStatus(fixture)} · Score {getScore(fixture)}
                                            </p>
                                          </div>
                                          <div className="flex items-center gap-3">
                                            <SourceBadge source={fixturesResponse.source} />
                                            <button
                                              type="button"
                                              onClick={() => void inspectFixture(fixture.id)}
                                              disabled={inspectingFixtureId === String(fixture.id)}
                                              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                              {inspectingFixtureId === String(fixture.id) ? "Inspecting..." : "Inspect Fixture Data"}
                                            </button>
                                          </div>
                                        </div>

                                        {inspectResponse ? (
                                          <div className="mt-4 space-y-3">
                                            <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
                                              {[
                                                { label: "Events", value: inspectResponse.debug.eventsCount },
                                                { label: "Lineups", value: inspectResponse.debug.lineupsCount },
                                                { label: "Statistics", value: inspectResponse.debug.statisticsCount },
                                                { label: "Predictions", value: inspectResponse.debug.predictionsAvailable ? "Yes" : "No" },
                                                { label: "Odds", value: inspectResponse.debug.oddsAvailable ? "Yes" : "No" },
                                                { label: "Player Stats", value: inspectResponse.debug.playerStatsAvailable ? "Yes" : "No" },
                                              ].map((item) => (
                                                <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                                                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{item.label}</p>
                                                  <p className="mt-2 text-xl font-semibold text-slate-950">{item.value}</p>
                                                </div>
                                              ))}
                                            </div>
                                            {inspectResponse.debug.predictionBundle ? (
                                              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Prediction Bundle</p>
                                                <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-600">
                                                  <span>Confidence: <strong>{inspectResponse.debug.predictionBundle.confidenceLabel}</strong></span>
                                                  <span>Sports API: <strong>{inspectResponse.debug.predictionBundle.sportsApiStatus}</strong></span>
                                                  <span>Market: <strong>{inspectResponse.debug.predictionBundle.marketStatus}</strong></span>
                                                  <span>Poisson: <strong>{inspectResponse.debug.predictionBundle.poissonStatus}</strong></span>
                                                  <span>xG source: <strong>{inspectResponse.debug.predictionBundle.xgSource}</strong></span>
                                                </div>
                                                {inspectResponse.debug.predictionBundle.warnings.length > 0 ? (
                                                  <ul className="mt-2 space-y-0.5">
                                                    {inspectResponse.debug.predictionBundle.warnings.map((w) => (
                                                      <li key={w} className="text-xs text-amber-600">⚠ {w}</li>
                                                    ))}
                                                  </ul>
                                                ) : null}
                                              </div>
                                            ) : null}
                                          </div>
                                        ) : null}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                                  No fixtures returned for this league and season.
                                </div>
                              )}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                    No candidates returned for “{search}”.
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
