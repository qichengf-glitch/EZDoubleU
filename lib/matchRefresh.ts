/** Refresh while any fixture is live (scores, minute, events). */
export const LIVE_REFRESH_MS = 30_000;

/** Refresh when nothing is live — standings and schedules change slowly. */
export const IDLE_REFRESH_MS = 5 * 60_000;

export type RefreshableMatch = {
  status: "scheduled" | "live" | "finished";
};

export function hasLiveMatches(matches: RefreshableMatch[]) {
  return matches.some((match) => match.status === "live");
}

export function getRefreshIntervalMs(matches: RefreshableMatch[]) {
  return hasLiveMatches(matches) ? LIVE_REFRESH_MS : IDLE_REFRESH_MS;
}
