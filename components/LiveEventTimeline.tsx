"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRightLeft } from "lucide-react";

import { CountryFlag } from "@/components/CountryFlag";
import type { AppMatch, AppMatchEvent } from "@/lib/dataNormalizers";

type TimelineSide = "home" | "away" | "neutral";

type TimelineColumn = {
  key: string;
  minuteValue: number;
  label: string;
  homeEvents: AppMatchEvent[];
  awayEvents: AppMatchEvent[];
  neutralEvents: AppMatchEvent[];
};

type TimelineEventGroup = {
  key: string;
  type: AppMatchEvent["type"];
  events: AppMatchEvent[];
};

type HoveredTooltip = {
  group: TimelineEventGroup;
  rect: DOMRect;
  side: "left" | "right";
};

function eventMinuteValue(event: AppMatchEvent) {
  return event.minute + (event.extraMinute ?? 0);
}

function formatMinute(event: AppMatchEvent) {
  return `${event.minute}${event.extraMinute ? `+${event.extraMinute}` : ""}'`;
}

function formatMinuteFromValue(minuteValue: number) {
  if (!minuteValue) {
    return "0'";
  }

  const baseMinute = Math.floor(minuteValue);
  const extraMinute = Math.round((minuteValue - baseMinute) * 10);
  return `${baseMinute}${extraMinute > 0 ? `+${extraMinute}` : ""}'`;
}

function eventIcon(type: AppMatchEvent["type"]) {
  switch (type) {
    case "kickoff":
      return <span className="text-sm">▶️</span>;
    case "goal":
      return <span className="text-base">⚽️</span>;
    case "penalty_goal":
      return <span className="text-base">🥅</span>;
    case "penalty_missed":
      return (
        <span className="relative inline-flex h-4 w-5 items-center justify-center">
          <span className="absolute left-0 top-1/2 -translate-y-1/2 text-[0.78rem]">❌</span>
          <span className="absolute left-[0.36rem] top-1/2 -translate-y-1/2 text-[0.88rem]">🥅</span>
        </span>
      );
    case "yellow_card":
      return <span className="text-sm">🟡</span>;
    case "second_yellow_red":
      return (
        <span className="relative inline-flex h-4 w-7 items-center">
          <span className="absolute left-0 text-sm">🟡</span>
          <span className="absolute left-[0.18rem] text-sm">🟡</span>
          <span className="absolute left-[1.15rem] text-sm">🔴</span>
        </span>
      );
    case "red_card":
      return <span className="text-sm">🔴</span>;
    case "substitution":
      return <ArrowRightLeft className="h-3.5 w-3.5 text-wc-blue" strokeWidth={2.2} />;
    case "var":
      return <span className="text-[0.68rem] font-bold text-slate-600">VAR</span>;
    default:
      return <span className="text-sm">•</span>;
  }
}

function eventLabel(type: AppMatchEvent["type"]) {
  switch (type) {
    case "kickoff":
      return "KO";
    case "goal":
      return "GOAL";
    case "penalty_goal":
      return "PEN";
    case "penalty_missed":
      return "PEN MISS";
    case "yellow_card":
      return "YELLOW";
    case "second_yellow_red":
      return "2ND YEL";
    case "red_card":
      return "RED";
    case "substitution":
      return "SUB";
    case "var":
      return "VAR";
    default:
      return "EVENT";
  }
}

function markerClass(type: AppMatchEvent["type"]) {
  switch (type) {
    case "kickoff":
      return "border-emerald-500 bg-white";
    case "goal":
      return "border-emerald-500 bg-emerald-500";
    case "penalty_goal":
      return "border-wc-blue bg-wc-blue";
    case "penalty_missed":
      return "border-amber-500 bg-amber-500";
    case "yellow_card":
      return "border-amber-400 bg-amber-400";
    case "second_yellow_red":
      return "border-orange-500 bg-orange-500";
    case "red_card":
      return "border-wc-red bg-wc-red";
    case "substitution":
      return "border-wc-blue bg-white";
    case "var":
      return "border-slate-500 bg-slate-500";
    default:
      return "border-slate-400 bg-slate-400";
  }
}

function getTimelineLength(match: AppMatch, events: AppMatchEvent[]) {
  const eventMax = Math.max(0, ...events.map(eventMinuteValue));
  return Math.max(90, match.minute ?? 0, eventMax);
}

function getProgressPercent(match: AppMatch, timelineLength: number) {
  if (match.status === "scheduled") {
    return 0;
  }

  if (match.status === "finished") {
    return 100;
  }

  return Math.min(100, ((match.minute ?? 0) / timelineLength) * 100);
}

function normalizeTeamKey(value?: string) {
  return (value ?? "").trim().toLowerCase();
}

function getEventSide(event: AppMatchEvent, match: AppMatch): TimelineSide {
  const eventTeam = normalizeTeamKey(event.team);
  const homeTeam = normalizeTeamKey(match.homeTeam.name);
  const awayTeam = normalizeTeamKey(match.awayTeam.name);

  if (event.type === "kickoff") {
    return "neutral";
  }

  if (eventTeam === homeTeam) {
    return "home";
  }

  if (eventTeam === awayTeam) {
    return "away";
  }

  return "neutral";
}

function getTimelineEvents(match: AppMatch) {
  const kickoffEvent: AppMatchEvent = {
    minute: 0,
    type: "kickoff",
    team: "Match",
    description: "Kick-off",
  };

  return [kickoffEvent, ...(match.events ?? [])].sort((left, right) => eventMinuteValue(left) - eventMinuteValue(right));
}

function buildTimelineColumns(match: AppMatch, events: AppMatchEvent[]) {
  const map = new Map<string, TimelineColumn>();

  const ensureColumn = (minuteValue: number, label?: string) => {
    const key = String(minuteValue);

    if (!map.has(key)) {
      map.set(key, {
        key,
        minuteValue,
        label: label ?? formatMinuteFromValue(minuteValue),
        homeEvents: [],
        awayEvents: [],
        neutralEvents: [],
      });
    }

    return map.get(key)!;
  };

  ensureColumn(0, "KO");

  if ((match.minute ?? 0) > 45 || match.status === "finished") {
    ensureColumn(45, "45'");
  }

  if (match.status === "finished") {
    ensureColumn(Math.max(90, match.minute ?? 90), "FT");
  }

  events.forEach((event) => {
    const minuteValue = eventMinuteValue(event);
    const column = ensureColumn(minuteValue);
    const side = getEventSide(event, match);

    if (side === "home") {
      column.homeEvents.push(event);
    } else if (side === "away") {
      column.awayEvents.push(event);
    } else {
      column.neutralEvents.push(event);
    }
  });

  return Array.from(map.values()).sort((left, right) => left.minuteValue - right.minuteValue);
}

function buildVisibleTimelineLabels(
  columns: TimelineColumn[],
  timelineLength: number,
  timelineWidth: number,
  currentMinute?: number,
) {
  const visibleKeys = new Set<string>();
  const occupiedPositions: number[] = [];
  const railStart = 24;
  const railWidth = timelineWidth - 48;
  const minGap = 54;

  const currentPosition =
    typeof currentMinute === "number"
      ? railStart + railWidth * Math.max(0, Math.min(1, currentMinute / timelineLength))
      : null;

  if (currentPosition !== null) {
    occupiedPositions.push(currentPosition);
  }

  columns.forEach((column) => {
    const isAnchor =
      column.minuteValue === 0 ||
      column.minuteValue === 45 ||
      column.label === "FT" ||
      column.minuteValue === timelineLength;

    if (isAnchor) {
      visibleKeys.add(column.key);
      occupiedPositions.push(railStart + railWidth * (column.minuteValue / timelineLength));
    }
  });

  columns.forEach((column) => {
    if (visibleKeys.has(column.key)) {
      return;
    }

    const hasEvents = column.homeEvents.length || column.awayEvents.length || column.neutralEvents.length;
    if (!hasEvents) {
      return;
    }

    const position = railStart + railWidth * (column.minuteValue / timelineLength);
    const tooClose = occupiedPositions.some((occupied) => Math.abs(occupied - position) < minGap);

    if (!tooClose) {
      visibleKeys.add(column.key);
      occupiedPositions.push(position);
    }
  });

  return visibleKeys;
}

function groupEvents(events: AppMatchEvent[]) {
  const groups = new Map<string, TimelineEventGroup>();

  events.forEach((event) => {
    const key = event.type === "substitution" ? "substitution" : `${event.type}:${event.player ?? event.description}`;

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        type: event.type,
        events: [],
      });
    }

    groups.get(key)!.events.push(event);
  });

  return Array.from(groups.values());
}

function eventSummary(event: AppMatchEvent) {
  if (event.type === "substitution" && event.player && event.relatedPlayer) {
    return `${event.player} off → ${event.relatedPlayer} on`;
  }

  return event.description;
}

function TimelineEventTooltip({ group }: { group: TimelineEventGroup }) {
  return (
    <div className="w-[300px] max-w-[min(300px,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-300/70">
      <div className="flex items-center gap-2">
        <div className="shrink-0">{eventIcon(group.type)}</div>
        <div>
          <p className="text-[0.78rem] font-semibold text-slate-950">{eventLabel(group.type)}</p>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-slate-500">
            {formatMinute(group.events[0])}
          </p>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {group.events.map((event, index) => (
          <div key={`${group.key}-${index}`} className="rounded-lg bg-slate-50 px-3 py-2">
            <p className="break-words text-[0.72rem] font-medium leading-4 text-slate-950">
              {event.team}
              {event.player ? ` • ${event.player}` : ""}
            </p>
            <p className="mt-1 break-words text-[0.68rem] leading-4 text-slate-600">{eventSummary(event)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function FloatingTimelineTooltip({ hovered }: { hovered: HoveredTooltip | null }) {
  if (!hovered || typeof document === "undefined") {
    return null;
  }

  const { rect, side, group } = hovered;
  const style =
    side === "left"
      ? {
          position: "fixed" as const,
          left: rect.left - 12,
          top: rect.top + rect.height / 2,
          transform: "translate(-100%, -50%)",
        }
      : {
          position: "fixed" as const,
          left: rect.right + 12,
          top: rect.top + rect.height / 2,
          transform: "translate(0, -50%)",
        };

  return createPortal(
    <div className="pointer-events-none z-[9999]" style={style}>
      <TimelineEventTooltip group={group} />
    </div>,
    document.body,
  );
}

function TimelineEventMarker({
  group,
  direction,
  offset,
  onHoverChange,
}: {
  group: TimelineEventGroup;
  direction: "up" | "down" | "center";
  offset: number;
  onHoverChange: (hovered: HoveredTooltip | null) => void;
}) {
  const markerTop =
    direction === "up" ? 52 - offset * 38 : direction === "down" ? 120 + offset * 38 : 88;
  const connectorHeight =
    direction === "up" ? Math.max(10, 104 - (markerTop + 32)) : direction === "down" ? Math.max(10, markerTop - 104) : 0;

  return (
    <div
      className="absolute left-1/2 z-10 -translate-x-1/2 hover:z-[120]"
      style={{ top: `${markerTop}px` }}
    >
      <div className="group relative z-10 flex items-center justify-center hover:z-[120]">
        {direction !== "center" ? (
          <div
            className="absolute left-1/2 w-px -translate-x-1/2 bg-slate-300"
            style={
              direction === "up"
                ? { top: "100%", height: `${connectorHeight}px` }
                : { bottom: "100%", height: `${connectorHeight}px` }
            }
          />
        ) : null}
        <div
          className={`flex h-8 min-w-8 items-center justify-center rounded-full border bg-white px-1 shadow-sm ${markerClass(group.type)}`}
          aria-label={`${formatMinute(group.events[0])} ${eventLabel(group.type)}`}
          onMouseEnter={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const side = rect.left > window.innerWidth * 0.66 ? "left" : "right";
            onHoverChange({ group, rect, side });
          }}
          onMouseLeave={() => onHoverChange(null)}
        >
          {eventIcon(group.type)}
        </div>
        {group.events.length > 1 ? (
          <div className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-wc-blue px-1 text-[0.58rem] font-semibold text-white">
            {group.events.length}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function LiveEventTimeline({ match }: { match: AppMatch }) {
  const [hoveredTooltip, setHoveredTooltip] = useState<HoveredTooltip | null>(null);
  const events = getTimelineEvents(match);
  const columns = buildTimelineColumns(match, events);
  const timelineLength = getTimelineLength(match, events);
  const progressPercent = getProgressPercent(match, timelineLength);
  const timelineWidthForLabels = Math.max(1120, columns.length * 72);
  const currentMinuteLabel =
    match.status === "live" ? `${match.minute ?? 0}' live` : match.status === "finished" ? "FT" : "Scheduled";
  const visibleLabelKeys = buildVisibleTimelineLabels(
    columns,
    timelineLength,
    timelineWidthForLabels,
    match.status === "live" ? match.minute : undefined,
  );

  return (
    <div className="panel p-5">
      <p className="eyebrow">Match Timeline</p>

      <div className="mt-4 rounded-[1.25rem] border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
            <CountryFlag
              country={match.homeTeam.country ?? match.homeTeam.name}
              code={match.homeTeam.code}
              flagEmoji={match.homeTeam.flagEmoji}
              logo={match.homeTeam.logo}
              className="text-base"
            />
            <span>{match.homeTeam.name}</span>
          </div>
          <div className="text-sm font-semibold text-slate-500">
            {currentMinuteLabel}
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
            <span>{match.awayTeam.name}</span>
            <CountryFlag
              country={match.awayTeam.country ?? match.awayTeam.name}
              code={match.awayTeam.code}
              flagEmoji={match.awayTeam.flagEmoji}
              logo={match.awayTeam.logo}
              className="text-base"
            />
          </div>
        </div>

        <div className="mt-5 overflow-visible pb-2">
          <div className="relative w-full" style={{ height: "240px" }}>
            <div className="absolute left-6 top-[56px]">
              <CountryFlag
                country={match.homeTeam.country ?? match.homeTeam.name}
                code={match.homeTeam.code}
                flagEmoji={match.homeTeam.flagEmoji}
                logo={match.homeTeam.logo}
                className="text-base"
              />
            </div>
            <div className="absolute left-6 top-[146px]">
              <CountryFlag
                country={match.awayTeam.country ?? match.awayTeam.name}
                code={match.awayTeam.code}
                flagEmoji={match.awayTeam.flagEmoji}
                logo={match.awayTeam.logo}
                className="text-base"
              />
            </div>
            <div className="absolute left-6 right-6 top-[104px] h-1 rounded-full bg-slate-300" />
            <div
              className="absolute left-6 top-[104px] h-1 rounded-full bg-emerald-500"
              style={{ width: `calc((100% - 3rem) * ${progressPercent / 100})` }}
            />
            {match.status === "live" ? (
              <div
                className="absolute top-[94px] z-10 -translate-x-1/2"
                style={{ left: `calc(1.5rem + (100% - 3rem) * ${progressPercent / 100})` }}
              >
                <div className="rounded-full border border-amber-300 bg-amber-400 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-white shadow-sm">
                  {match.minute ?? 0}'
                </div>
              </div>
            ) : null}

            {columns.map((column) => {
              const position = Math.max(0, Math.min(100, (column.minuteValue / timelineLength) * 100));
              const isRailAnchor = column.minuteValue === 0 || column.minuteValue === 45;
              const showMinuteLabel = visibleLabelKeys.has(column.key) && !isRailAnchor;
              return (
                <div
                  key={column.key}
                  className="absolute top-0 h-full -translate-x-1/2"
                  style={{ left: `calc(1.5rem + (100% - 3rem) * ${position / 100})` }}
                >
                  <div className="relative h-full w-12">
                    {groupEvents(column.homeEvents).map((group, index) => (
                      <TimelineEventMarker
                        key={`${column.key}-home-${group.key}`}
                        group={group}
                        direction="up"
                        offset={index}
                        onHoverChange={setHoveredTooltip}
                      />
                    ))}
                    {groupEvents(column.awayEvents).map((group, index) => (
                      <TimelineEventMarker
                        key={`${column.key}-away-${group.key}`}
                        group={group}
                        direction="down"
                        offset={index}
                        onHoverChange={setHoveredTooltip}
                      />
                    ))}
                    {showMinuteLabel ? (
                      <div className="absolute left-1/2 top-[104px] z-30 -translate-x-1/2 -translate-y-1/2 text-center">
                        <p className="whitespace-nowrap rounded-full bg-white/95 px-1.5 py-0.5 text-[0.72rem] font-bold text-slate-700 shadow-sm">
                          {column.label}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}

            <div className="absolute left-6 top-[104px] z-20 -translate-y-1/2 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[0.72rem] font-bold text-slate-700 shadow-sm">
              KO
            </div>
            {timelineLength >= 45 ? (
              <div className="absolute left-1/2 top-[104px] z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[0.72rem] font-bold text-slate-700 shadow-sm">
                HT
              </div>
            ) : null}
            <div className="absolute right-6 top-[104px] z-20 -translate-y-1/2 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[0.72rem] font-bold text-slate-700 shadow-sm">
              FT
            </div>

          </div>
        </div>
      </div>
      <FloatingTimelineTooltip hovered={hoveredTooltip} />
    </div>
  );
}
