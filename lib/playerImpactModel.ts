export type PlayerSeasonStats = {
  playerId: number | string;
  name: string;
  teamId?: number | string;
  teamName?: string;
  position?: string;
  minutes?: number;
  appearances?: number;
  goals?: number;
  assists?: number;
  shots?: number;
  shotsOnTarget?: number;
  rating?: number;
  injured?: boolean;
};

export type PlayerLineupInfo = {
  playerId: number | string;
  name: string;
  teamId?: number | string;
  teamName?: string;
  position?: string;
  grid?: string | null;
  isStarter: boolean;
};

export type PlayerImpactResult = {
  id: number | string;
  name: string;
  team: string;
  position?: string;
  isStarter: boolean;
  expectedMinutes: number;
  goalProbability: number;
  assistProbability: number;
  impactScore: number;
  formIndex: number;
  availabilityScore: number;
  dataConfidence: number;
  confidenceLabel: "Low" | "Medium" | "High";
  modelVersion: "v1-data-driven" | "lineup-only-estimate" | "fallback-demo";
  explanation: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeApiFootballPlayerStats(apiResponse: any): PlayerSeasonStats[] {
  if (!apiResponse?.response) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (apiResponse.response as any[]).map((entry: any) => {
    const player = entry.player ?? {};
    const stats = (entry.statistics ?? [])[0] ?? {};
    const games = stats.games ?? {};
    const goalsData = stats.goals ?? {};
    const shots = stats.shots ?? {};
    return {
      playerId: player.id ?? "",
      name: player.name ?? "",
      teamId: stats.team?.id,
      teamName: stats.team?.name,
      position: games.position,
      minutes: games.minutes ?? undefined,
      appearances: games.appearences ?? undefined,
      goals: goalsData.total ?? undefined,
      assists: goalsData.assists ?? undefined,
      shots: shots.total ?? undefined,
      shotsOnTarget: shots.on ?? undefined,
      rating: games.rating ? parseFloat(games.rating) : undefined,
      injured: player.injured ?? false,
    };
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeLineupsToPlayerLineupInfo(lineupsResponse: any[]): PlayerLineupInfo[] {
  if (!Array.isArray(lineupsResponse)) return [];
  const result: PlayerLineupInfo[] = [];
  for (const lineup of lineupsResponse) {
    const teamName = lineup.team?.name ?? "";
    const teamId = lineup.team?.id;
    for (const entry of lineup.startXI ?? []) {
      result.push({
        playerId: entry.player?.id ?? `${teamId}-s-${result.length}`,
        name: entry.player?.name ?? "",
        teamId,
        teamName,
        position: entry.player?.pos,
        grid: entry.player?.grid ?? null,
        isStarter: true,
      });
    }
    for (const entry of lineup.substitutes ?? []) {
      result.push({
        playerId: entry.player?.id ?? `${teamId}-sub-${result.length}`,
        name: entry.player?.name ?? "",
        teamId,
        teamName,
        position: entry.player?.pos,
        grid: entry.player?.grid ?? null,
        isStarter: false,
      });
    }
  }
  return result;
}

function positionGoalWeight(pos?: string): number {
  if (!pos) return 0.50;
  const p = pos.toUpperCase();
  if (p === "G" || p === "GK") return 0.02;
  if (p === "D" || p === "CB" || p === "DC") return 0.15;
  if (p === "FB" || p === "WB" || p === "LB" || p === "RB" || p === "DL" || p === "DR") return 0.25;
  if (p === "M" || p === "DM" || p === "CM" || p === "MC" || p === "MD" || p === "ML" || p === "MR") return 0.45;
  if (p === "AM" || p === "CAM" || p === "SS") return 0.70;
  if (p === "LW" || p === "RW" || p === "W" || p === "AML" || p === "AMR") return 0.85;
  if (p === "F" || p === "CF" || p === "ST" || p === "FW" || p === "S") return 1.00;
  return 0.50;
}

function positionAssistWeight(pos?: string): number {
  if (!pos) return 0.55;
  const p = pos.toUpperCase();
  if (p === "G" || p === "GK") return 0.02;
  if (p === "D" || p === "CB" || p === "DC") return 0.20;
  if (p === "FB" || p === "WB" || p === "LB" || p === "RB" || p === "DL" || p === "DR") return 0.45;
  if (p === "M" || p === "DM" || p === "CM" || p === "MC" || p === "MD" || p === "ML" || p === "MR") return 0.70;
  if (p === "AM" || p === "CAM" || p === "SS") return 1.00;
  if (p === "LW" || p === "RW" || p === "W" || p === "AML" || p === "AMR") return 0.90;
  if (p === "F" || p === "CF" || p === "ST" || p === "FW" || p === "S") return 0.55;
  return 0.55;
}

function per90(stat: number | undefined, minutes: number | undefined): number {
  if (!stat || !minutes || minutes < 1) return 0;
  return (stat / minutes) * 90;
}

function normalize(values: number[]): number[] {
  const max = Math.max(...values, 0.001);
  return values.map((v) => v / max);
}

export function buildPlayerImpactSignals({
  lineupPlayers,
  playerStats,
  homeTeamXg = 1.35,
  awayTeamXg = 1.10,
}: {
  lineupPlayers: PlayerLineupInfo[];
  playerStats: PlayerSeasonStats[];
  homeTeamXg?: number;
  awayTeamXg?: number;
}): PlayerImpactResult[] {
  const statsById = new Map<string | number, PlayerSeasonStats>();
  const statsByName = new Map<string, PlayerSeasonStats>();
  for (const s of playerStats) {
    statsById.set(s.playerId, s);
    statsByName.set(s.name.toLowerCase(), s);
  }

  const hasLineup = lineupPlayers.length > 0;
  const hasPlayerStats = playerStats.length > 0;

  // Group players by team to calculate relative shares
  const teamIds = [...new Set(lineupPlayers.map((p) => String(p.teamId ?? p.teamName)))];

  type PlayerWork = {
    lineup: PlayerLineupInfo;
    stats?: PlayerSeasonStats;
    goalsPer90: number;
    assistsPer90: number;
    shotsPer90: number;
    shotsOnTargetPer90: number;
    expectedMinutes: number;
    teamXg: number;
  };

  const works: PlayerWork[] = lineupPlayers.map((lp) => {
    const stats =
      statsById.get(lp.playerId) ??
      statsById.get(Number(lp.playerId)) ??
      statsByName.get(lp.name.toLowerCase());

    const mins = stats?.minutes ?? 0;
    return {
      lineup: lp,
      stats,
      goalsPer90: per90(stats?.goals, mins),
      assistsPer90: per90(stats?.assists, mins),
      shotsPer90: per90(stats?.shots, mins),
      shotsOnTargetPer90: per90(stats?.shotsOnTarget, mins),
      expectedMinutes: lp.isStarter ? 75 : 25,
      teamXg:
        lp.teamId === lineupPlayers.find((x) => x.isStarter)?.teamId
          ? homeTeamXg
          : awayTeamXg,
    };
  });

  // Per-team normalization for shares
  return teamIds.flatMap((teamKey) => {
    const teamPlayers = works.filter(
      (w) => String(w.lineup.teamId ?? w.lineup.teamName) === teamKey,
    );
    if (!teamPlayers.length) return [];

    const xg = teamPlayers[0].teamXg;

    const goalsPer90s = normalize(teamPlayers.map((w) => w.goalsPer90));
    const assistsPer90s = normalize(teamPlayers.map((w) => w.assistsPer90));
    const shotsPer90s = normalize(teamPlayers.map((w) => w.shotsPer90));
    const sotsOnTargetPer90s = normalize(teamPlayers.map((w) => w.shotsOnTargetPer90));

    const rawGoalThreats = teamPlayers.map((w, i) => {
      const minutesFactor = w.expectedMinutes / 90;
      return (
        0.40 * goalsPer90s[i] +
        0.25 * shotsPer90s[i] +
        0.20 * sotsOnTargetPer90s[i] +
        0.10 * positionGoalWeight(w.lineup.position) +
        0.05 * minutesFactor
      );
    });

    const rawAssistThreats = teamPlayers.map((w, i) => {
      const minutesFactor = w.expectedMinutes / 90;
      const teamXgFactor = Math.min(xg / 2, 1);
      return (
        0.50 * assistsPer90s[i] +
        0.20 * positionAssistWeight(w.lineup.position) +
        0.15 * teamXgFactor +
        0.15 * minutesFactor
      );
    });

    const totalGoalThreat = Math.max(rawGoalThreats.reduce((a, b) => a + b, 0), 0.001);
    const totalAssistThreat = Math.max(rawAssistThreats.reduce((a, b) => a + b, 0), 0.001);

    return teamPlayers.map((w, i) => {
      const goalShare = rawGoalThreats[i] / totalGoalThreat;
      const assistShare = rawAssistThreats[i] / totalAssistThreat;
      const minutesFactor = w.expectedMinutes / 90;

      const playerXg = xg * goalShare * minutesFactor;
      const playerXa = xg * assistShare * minutesFactor;

      const goalProb = 1 - Math.exp(-playerXg);
      const assistProb = 1 - Math.exp(-playerXa);

      const isInjured = w.stats?.injured ?? false;
      const availabilityScore = isInjured ? 0 : 1;

      const normalizedRating = w.stats?.rating ? Math.min((w.stats.rating - 5) / 5, 1) : 0.5;
      const lineupRoleScore = w.lineup.isStarter ? 1 : 0.33;

      const impactScore = 100 * (
        0.40 * goalProb +
        0.25 * assistProb +
        0.15 * lineupRoleScore +
        0.10 * normalizedRating +
        0.10 * availabilityScore
      );

      const hasStats = Boolean(w.stats);
      const hasShootingStats = Boolean(w.stats?.shots !== undefined);
      const hasRating = Boolean(w.stats?.rating !== undefined);

      const dataConfidence =
        0.35 * (hasLineup ? 1 : 0) +
        0.35 * (hasStats ? 1 : 0) +
        0.15 * (xg > 1 ? 1 : 0) +
        0.10 * (hasShootingStats ? 1 : 0) +
        0.05 * (hasRating ? 1 : 0);

      const confidenceLabel: PlayerImpactResult["confidenceLabel"] =
        dataConfidence >= 0.75 ? "High" : dataConfidence >= 0.45 ? "Medium" : "Low";

      const modelVersion: PlayerImpactResult["modelVersion"] = hasStats
        ? "v1-data-driven"
        : hasLineup
          ? "lineup-only-estimate"
          : "fallback-demo";

      const explanation = hasStats
        ? "Estimated from lineup role, season production, position weight, and team expected goals."
        : "Lineup-only estimate; season stats not available for this player.";

      return {
        id: w.lineup.playerId,
        name: w.lineup.name,
        team: w.lineup.teamName ?? "",
        position: w.lineup.position,
        isStarter: w.lineup.isStarter,
        expectedMinutes: w.expectedMinutes,
        goalProbability: Math.min(goalProb, 0.99),
        assistProbability: Math.min(assistProb, 0.99),
        impactScore: Math.min(impactScore, 100),
        formIndex: w.stats?.rating ?? 0,
        availabilityScore,
        dataConfidence,
        confidenceLabel,
        modelVersion,
        explanation,
      } satisfies PlayerImpactResult;
    });
  });
}
