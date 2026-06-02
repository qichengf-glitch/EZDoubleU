import Link from "next/link";

import { CountryFlag } from "@/components/CountryFlag";
import { SourceBadge } from "@/components/SourceBadge";
import type { AppMatch, AppPlayerProfile, AppTeam } from "@/lib/dataNormalizers";
import { formatPercent } from "@/lib/modelUtils";

function getTeamCode(team: AppTeam) {
  return (team.code ?? team.name.slice(0, 3)).toUpperCase();
}

function getStatusLabel(match: AppMatch) {
  if (match.status === "live") {
    return `${match.minute ?? 0}'`;
  }

  if (match.status === "finished") {
    return "FT";
  }

  return new Date(match.kickoffTime).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getScoreLabel(match: AppMatch) {
  if (typeof match.homeScore === "number" && typeof match.awayScore === "number") {
    return `${match.homeScore}-${match.awayScore}`;
  }

  return getStatusLabel(match);
}

function getFeaturedTeam(match: AppMatch) {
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

export function CommandCenterPanel({
  source,
  sourceLabel,
  liveBoard,
  featuredMatch,
  scoringLeaders,
}: {
  source: "api-football" | "fallback";
  sourceLabel?: string;
  liveBoard: AppMatch[];
  featuredMatch: AppMatch;
  scoringLeaders: AppPlayerProfile[];
}) {
  const featuredTeam = getFeaturedTeam(featuredMatch);

  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-slate-50 px-4 py-3 sm:px-5">
        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.36em] text-slate-500">
            Command Center
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Live Board, Featured Match, and Player Watchlist in one connected intelligence panel.
          </p>
        </div>
        <SourceBadge source={source} label={sourceLabel} className="shrink-0" />
      </div>

      <div className="grid xl:grid-cols-[1fr_1.08fr_0.86fr]">
        <section className="border-b border-slate-200 p-4 sm:p-5 md:border-r md:border-b-0">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-950">Live Board</h2>
            <span className="text-xs uppercase tracking-[0.24em] text-slate-500">Control Feed</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[320px] space-y-2">
              {liveBoard.map((match) => (
                <Link
                  key={match.id}
                  href={`/matches/${match.id}`}
                  className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm transition hover:border-blue-200 hover:bg-white hover:shadow-sm"
                >
                  <div className="flex items-center gap-2 text-slate-950">
                    <CountryFlag country={match.homeTeam.country ?? match.homeTeam.name} code={match.homeTeam.code} flagEmoji={match.homeTeam.flagEmoji} logo={match.homeTeam.logo} className="text-lg" />
                    <span className="font-semibold tracking-[0.18em]">{getTeamCode(match.homeTeam)}</span>
                  </div>
                  <span className="font-mono text-base text-slate-800">{getScoreLabel(match)}</span>
                  <div className="flex items-center justify-end gap-2 text-slate-950">
                    <span className="font-semibold tracking-[0.18em]">{getTeamCode(match.awayTeam)}</span>
                    <CountryFlag country={match.awayTeam.country ?? match.awayTeam.name} code={match.awayTeam.code} flagEmoji={match.awayTeam.flagEmoji} logo={match.awayTeam.logo} className="text-lg" />
                  </div>
                  <span
                    className="text-right font-mono text-xs uppercase tracking-[0.18em]"
                    style={{ color: match.status === "live" ? "var(--wc-green)" : "var(--wc-blue)" }}
                  >
                    {getStatusLabel(match)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-slate-200 p-4 sm:p-5 xl:border-r xl:border-b-0">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-950">Featured Match</h2>
            <span className="text-xs uppercase tracking-[0.24em] text-slate-500">Match Outlook</span>
          </div>

          <div className="mt-5 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <CountryFlag country={featuredMatch.homeTeam.country ?? featuredMatch.homeTeam.name} code={featuredMatch.homeTeam.code} flagEmoji={featuredMatch.homeTeam.flagEmoji} logo={featuredMatch.homeTeam.logo} className="text-3xl" />
                <div>
                  <p className="text-lg font-semibold text-slate-950">{featuredMatch.homeTeam.name}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.24em] text-slate-500">
                    {getTeamCode(featuredMatch.homeTeam)}
                  </p>
                </div>
              </div>
              <div className="px-3 text-center">
                <p className="font-mono text-2xl text-slate-950">
                  {typeof featuredMatch.homeScore === "number" && typeof featuredMatch.awayScore === "number"
                    ? `${featuredMatch.homeScore}-${featuredMatch.awayScore}`
                    : getScoreLabel(featuredMatch)}
                </p>
                <p
                  className="mt-1 text-xs uppercase tracking-[0.22em]"
                  style={{ color: featuredMatch.status === "live" ? "var(--wc-green)" : "var(--wc-muted)" }}
                >
                  {featuredMatch.status === "live" ? "Live" : featuredMatch.status}
                </p>
              </div>
              <div className="flex items-center gap-3 text-right">
                <div>
                  <p className="text-lg font-semibold text-slate-950">{featuredMatch.awayTeam.name}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.24em] text-slate-500">
                    {getTeamCode(featuredMatch.awayTeam)}
                  </p>
                </div>
                <CountryFlag country={featuredMatch.awayTeam.country ?? featuredMatch.awayTeam.name} code={featuredMatch.awayTeam.code} flagEmoji={featuredMatch.awayTeam.flagEmoji} logo={featuredMatch.awayTeam.logo} className="text-3xl" />
              </div>
            </div>

            <div className="grid gap-3 text-sm text-slate-700 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-[0.68rem] uppercase tracking-[0.28em] text-slate-500">Stage / Venue / Status</p>
                <p className="mt-2 leading-6 text-slate-700">
                  {featuredMatch.status === "live" ? `Live ${featuredMatch.minute ?? 0}'` : getStatusLabel(featuredMatch)}
                  {" · "}
                  {featuredMatch.stage ?? "World Cup"}
                  {" · "}
                  {featuredMatch.venue ?? "Venue pending"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-[0.68rem] uppercase tracking-[0.28em] text-slate-500">Projected Score</p>
                <p className="mt-2 text-xl font-semibold text-slate-950">
                  {featuredMatch.topScores?.[0]?.score ?? getScoreLabel(featuredMatch)}
                </p>
              </div>
            </div>

            <div
              className="rounded-xl border border-slate-200 px-4 py-4"
              style={{
                background:
                  "linear-gradient(90deg, color-mix(in srgb, var(--wc-blue) 8%, white), white 50%, color-mix(in srgb, var(--wc-green) 8%, white))",
              }}
            >
              <p className="text-[0.68rem] uppercase tracking-[0.28em] text-slate-500">Win Probability</p>
              <p className="mt-2 text-lg font-semibold text-slate-950">
                {featuredTeam.team} win probability:{" "}
                <span style={{ color: "var(--wc-blue)" }}>{formatPercent(featuredTeam.probability)}</span>
              </p>
            </div>

            <Link
              href={`/matches/${featuredMatch.id}`}
              className="inline-flex items-center justify-center rounded-xl border px-4 py-3 text-sm font-medium transition hover:shadow-sm"
              style={{
                borderColor: "color-mix(in srgb, var(--wc-blue) 24%, white)",
                backgroundColor: "var(--wc-blue-soft)",
                color: "var(--wc-blue)",
              }}
            >
              Open Match Analysis
            </Link>
          </div>
        </section>

        <section className="border-t border-slate-200 p-4 sm:p-5 md:col-span-2 xl:col-span-1 xl:border-t-0">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-950">Scoring Leaders</h2>
            <span className="text-xs uppercase tracking-[0.24em] text-slate-500">Top 20 Players</span>
          </div>

          <div className="mt-4 max-h-[34rem] space-y-2 overflow-y-auto pr-1">
            {scoringLeaders.map((player, index) => (
              <Link
                key={player.id}
                href={`/players/${player.id}`}
                className="block rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 transition hover:border-blue-200 hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold"
                      style={{
                        borderColor: index < 3 ? "color-mix(in srgb, var(--wc-blue) 18%, white)" : "var(--wc-border)",
                        backgroundColor: index < 3 ? "var(--wc-blue-soft)" : "white",
                        color: index < 3 ? "var(--wc-blue)" : "var(--wc-muted)",
                      }}
                    >
                      #{index + 1}
                    </div>
                    <div className="flex items-center gap-2">
                      <CountryFlag country={player.country} className="text-lg" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-950">{player.name}</p>
                        <p className="mt-1 truncate text-xs uppercase tracking-[0.22em] text-slate-500">
                          {player.team} · {player.club}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm" style={{ color: "var(--wc-blue)" }}>
                      {formatPercent(player.goalProbability)}
                    </p>
                    <p className="mt-1 text-[0.68rem] uppercase tracking-[0.18em] text-slate-500">Goal Signal</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
