/** Runtime checks for API responses, since TypeScript types vanish in the build. */
import type { Game, PlayResult } from './types';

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
