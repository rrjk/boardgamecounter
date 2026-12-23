import { isGame, isPlayResult, isStats } from './guards';
import type {
  GameResult,
  Period,
  PeriodRef,
  PlayOutcome,
  StatsResult,
} from './types';

/** How long to wait for the server, in milliseconds. */
const TIMEOUT_MS = 10_000;

/**
 * Calls an API endpoint with a time limit.
 *
 * @param path - Endpoint and query string, relative to `api/`.
 * @param init - Options passed on to `fetch`.
 * @returns The response (also for HTTP errors), or null if the server could
 *   not be reached in time.
 */
async function call(
  path: string,
  init: RequestInit = {},
): Promise<Response | null> {
  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    return await fetch(`api/${path}`, { ...init, signal });
  } catch {
    return null;
  }
}

/**
 * Reads a JSON response body and checks its shape.
 *
 * @typeParam T - Expected type of the body.
 * @param response - A response whose body has not been read yet.
 * @param isValid - Type guard for the expected shape.
 * @returns The body, or null if it is not valid JSON or has the wrong shape.
 */
async function readJson<T>(
  response: Response,
  isValid: (value: unknown) => value is T,
): Promise<T | null> {
  try {
    const body: unknown = await response.json();
    return isValid(body) ? body : null;
  } catch {
    return null;
  }
}

/**
 * Looks up the game behind a QR link. Does not record anything.
 *
 * @param game - BoardGameGeek ID, as found in the link.
 * @param key - The game's UUID, as found in the link.
 * @returns The game, or why it could not be loaded.
 */
export async function getGame(game: string, key: string): Promise<GameResult> {
  const query = new URLSearchParams({ game, key });
  const response = await call(`game.php?${query}`);
  if (response?.status === 400 || response?.status === 404) {
    return { kind: 'invalid' };
  }
  if (!response?.ok) return { kind: 'error' };
  const body = await readJson(response, isGame);
  return body ? { kind: 'ok', game: body } : { kind: 'error' };
}

/**
 * Records a play. Safe to retry: the server ignores repeats for 5 minutes.
 *
 * @param game - BoardGameGeek ID.
 * @param key - The game's UUID.
 * @returns What happened to the play.
 */
export async function recordPlay(
  game: number,
  key: string,
): Promise<PlayOutcome> {
  const response = await call('play.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ game, key }),
  });
  if (response?.status === 409) return 'notOwned';
  if (response?.status === 400 || response?.status === 404) return 'invalid';
  if (!response?.ok) return 'error';
  const body = await readJson(response, isPlayResult);
  if (!body) return 'error';
  return body.counted ? 'counted' : 'already';
}

/**
 * Fetches the plays per game.
 *
 * @param code - Member code.
 * @param period - Kind of period.
 * @param ref - Which one; omit for the current period.
 * @returns The statistics, `denied` for a wrong code, or `error`.
 */
export async function getStats(
  code: string,
  period: Period,
  ref?: PeriodRef,
): Promise<StatsResult> {
  const response = await call('stats.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, period, ...ref }),
  });
  if (response?.status === 403) return { kind: 'denied' };
  if (!response?.ok) return { kind: 'error' };
  const stats = await readJson(response, isStats);
  return stats ? { kind: 'ok', stats } : { kind: 'error' };
}
