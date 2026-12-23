/** A game as returned by game.php. Keep the types here in line with docs/openapi.yaml. */
export interface Game {
  game: number;
  name: string;
  owned: boolean;
}

/** Response of play.php. `counted` is false for a repeat within 5 minutes. */
export interface PlayResult {
  game: number;
  name: string;
  counted: boolean;
}

/** Outcome of looking up a game, including the ways it can fail. */
export type GameResult =
  | { kind: 'ok'; game: Game }
  | { kind: 'invalid' } // unknown game or malformed link
  | { kind: 'error' }; // network or server problem

/** Outcome of recording a play. `error` means it is unknown whether it was counted. */
export type PlayOutcome =
  'counted' | 'already' | 'notOwned' | 'invalid' | 'error';

export type Period = 'week' | 'month' | 'year' | 'all';

/** Identifies one period; `number` is the ISO week or the month. */
export interface PeriodRef {
  year: number;
  number?: number;
}

export interface GamePlays {
  game: number;
  name: string;
  plays: number;
}

/** Response of stats.php. The date fields are absent for "all". */
export interface Stats {
  period: Period;
  year?: number;
  number?: number;
  from?: string;
  to?: string;
  previous?: PeriodRef;
  next?: PeriodRef | null;
  games: GamePlays[];
}

export type StatsResult =
  { kind: 'ok'; stats: Stats } | { kind: 'denied' } | { kind: 'error' };
