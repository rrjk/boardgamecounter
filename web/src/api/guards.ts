/** Runtime checks for API responses, since TypeScript types vanish in the build. */
import type { Game, GamePlays, PeriodRef, PlayResult, Stats } from './types';

/**
 * Checks that a value is an object, so its fields can be read.
 *
 * @param value - Anything.
 * @returns True for a non-null object.
 */
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Checks that a response body of game.php really is a Game.
 *
 * @param value - Parsed JSON.
 * @returns True if all fields are present with the right type.
 */
export function isGame(value: unknown): value is Game {
  return (
    isObject(value) &&
    typeof value.game === 'number' &&
    typeof value.name === 'string' &&
    typeof value.owned === 'boolean'
  );
}

/**
 * Checks that a response body of play.php really is a PlayResult.
 *
 * @param value - Parsed JSON.
 * @returns True if all fields are present with the right type.
 */
export function isPlayResult(value: unknown): value is PlayResult {
  return (
    isObject(value) &&
    typeof value.game === 'number' &&
    typeof value.name === 'string' &&
    typeof value.counted === 'boolean'
  );
}

/**
 * Checks an optional field: it may be absent, but if present must be valid.
 *
 * @param value - The field's value.
 * @param type - Required `typeof` result when present.
 * @returns True if absent or of the right type.
 */
function isOptional(value: unknown, type: 'number' | 'string'): boolean {
  return value === undefined || typeof value === type;
}

/**
 * Checks that a value identifies a period.
 *
 * @param value - Anything.
 * @returns True for an object with a year and an optional number.
 */
function isPeriodRef(value: unknown): value is PeriodRef {
  return (
    isObject(value) &&
    typeof value.year === 'number' &&
    isOptional(value.number, 'number')
  );
}

/**
 * Checks that a value is one row of the statistics.
 *
 * @param value - Anything.
 * @returns True if all fields are present with the right type.
 */
function isGamePlays(value: unknown): value is GamePlays {
  return (
    isObject(value) &&
    typeof value.game === 'number' &&
    typeof value.name === 'string' &&
    typeof value.plays === 'number'
  );
}

/**
 * Checks that a response body of stats.php really is a Stats object.
 *
 * @param value - Parsed JSON.
 * @returns True if every field, including the optional ones, is well formed.
 */
export function isStats(value: unknown): value is Stats {
  return (
    isObject(value) &&
    ['week', 'month', 'year', 'all'].includes(value.period as string) &&
    isOptional(value.year, 'number') &&
    isOptional(value.number, 'number') &&
    isOptional(value.from, 'string') &&
    isOptional(value.to, 'string') &&
    (value.previous === undefined || isPeriodRef(value.previous)) &&
    // `next` is null when the following period has not started yet.
    (value.next === undefined ||
      value.next === null ||
      isPeriodRef(value.next)) &&
    Array.isArray(value.games) &&
    value.games.every(isGamePlays)
  );
}
