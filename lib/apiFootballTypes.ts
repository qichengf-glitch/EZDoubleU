export type ApiFootballResponse<T> = {
  get: string;
  parameters: Record<string, string>;
  errors: unknown[];
  results: number;
  paging: {
    current: number;
    total: number;
  };
  response: T[];
};

export type ApiFootballLeague = {
  league: {
    id: number;
    name: string;
    type: string;
    logo?: string;
  };
  country: {
    name: string;
    code?: string;
    flag?: string;
  };
  seasons: {
    year: number;
    current?: boolean;
    coverage?: Record<string, unknown>;
  }[];
};

export type ApiFootballFixture = {
  fixture: {
    id: number;
    referee?: string;
    timezone?: string;
    date: string;
    timestamp?: number;
    venue?: {
      id?: number;
      name?: string;
      city?: string;
    };
    status: {
      long?: string;
      short?: string;
      elapsed?: number;
    };
  };
  league: {
    id: number;
    name: string;
    round?: string;
    season?: number;
    country?: string;
    logo?: string;
    flag?: string;
  };
  teams: {
    home: {
      id: number;
      name: string;
      code?: string;
      country?: string;
      logo?: string;
      winner?: boolean;
    };
    away: {
      id: number;
      name: string;
      code?: string;
      country?: string;
      logo?: string;
      winner?: boolean;
    };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
  score?: {
    halftime?: {
      home: number | null;
      away: number | null;
    };
    fulltime?: {
      home: number | null;
      away: number | null;
    };
  };
};

export type ApiFootballEvent = {
  time: {
    elapsed: number;
    extra?: number | null;
  };
  team: {
    id?: number;
    name: string;
    logo?: string;
  };
  player?: {
    id?: number;
    name?: string;
  };
  assist?: {
    id?: number;
    name?: string;
  };
  type: string;
  detail?: string;
  comments?: string;
};

export type ApiFootballLineup = {
  team: {
    id: number;
    name: string;
    logo?: string;
  };
  formation?: string;
  startXI?: {
    player: {
      id?: number;
      name?: string;
      number?: number;
      pos?: string;
      grid?: string;
    };
  }[];
  substitutes?: {
    player: {
      id?: number;
      name?: string;
      number?: number;
      pos?: string;
      grid?: string;
    };
  }[];
  coach?: {
    id?: number;
    name?: string;
  };
};

export type ApiFootballTeamStatistics = {
  team: {
    id: number;
    name: string;
    logo?: string;
  };
  statistics: {
    type: string;
    value: string | number | null;
  }[];
};

export type ApiFootballPrediction = {
  predictions?: {
    winner?: {
      id?: number;
      name?: string;
      comment?: string;
    };
    percent?: {
      home?: string;
      draw?: string;
      away?: string;
    };
    goals?: {
      home?: string;
      away?: string;
    };
    advice?: string;
  };
  teams?: {
    home?: {
      id?: number;
      name?: string;
      last_5?: {
        form?: string;
      };
    };
    away?: {
      id?: number;
      name?: string;
      last_5?: {
        form?: string;
      };
    };
  };
};

export type ApiFootballOdds = {
  fixture?: {
    id?: number;
  };
  bookmakers?: {
    id?: number;
    name?: string;
    bets?: {
      id?: number;
      name?: string;
      values?: {
        value: string;
        odd: string;
      }[];
    }[];
  }[];
};

export type ApiFootballStanding = {
  league: {
    id: number;
    name: string;
    country?: string;
    season: number;
    standings: {
      rank: number;
      team: {
        id: number;
        name: string;
        logo?: string;
      };
      points: number;
      goalsDiff: number;
      group?: string;
      form?: string;
      status?: string;
      description?: string;
      all: {
        played: number;
        win: number;
        draw: number;
        lose: number;
        goals: {
          for: number;
          against: number;
        };
      };
    }[][];
  };
};

export type LeagueCandidate = {
  id: number | string;
  name: string;
  country: string;
  type: string;
  seasons: number[];
  coverageFlags: string[];
};

export type ApiFootballDebugResponse = {
  source: "api-football" | "fallback";
  configured: boolean;
  requestStatus: "success" | "empty" | "error";
  error?: string;
  candidates: LeagueCandidate[];
};
