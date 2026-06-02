"use client";

import { useEffect, useRef } from "react";

import { getRefreshIntervalMs, type RefreshableMatch } from "@/lib/matchRefresh";

type UseLiveAwareRefreshOptions = {
  enabled?: boolean;
};

/**
 * Re-runs `refresh` on an adaptive timer: 30s when any match is live, otherwise 5 min.
 * Interval updates when `matches` changes after each refresh.
 */
export function useLiveAwareRefresh(
  refresh: () => void | Promise<void>,
  matches: RefreshableMatch[],
  options?: UseLiveAwareRefreshOptions,
) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  const enabled = options?.enabled ?? true;
  const intervalMs = getRefreshIntervalMs(matches);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const id = window.setInterval(() => {
      void refreshRef.current();
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [enabled, intervalMs]);
}
