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
