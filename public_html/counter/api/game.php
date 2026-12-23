<?php
/*
 * GET game.php?game=<BGG ID>&key=<UUID>
 * Returns the name and status of the game behind a QR code. Records nothing.
 */
declare(strict_types=1);
require __DIR__ . '/../../../counter/src/bootstrap.php';

require_method('GET');
// Query parameters arrive as strings; convert only plain digits to a number.
$game = $_GET['game'] ?? null;
$id = require_game_id([
    'game' => is_string($game) && ctype_digit($game) ? (int) $game : null,
]);
$key = require_key($_GET);

$query = db()->prepare('SELECT name, owned FROM games WHERE bgg_id = ? AND uuid = ?');
$query->execute([$id, $key]);
$row = $query->fetch();
// The same answer for a wrong ID or key, so games cannot be discovered.
if ($row === false) {
    respond(404, ['error' => 'Unknown game']);
}

respond(200, ['game' => $id, 'name' => $row['name'], 'owned' => (bool) $row['owned']]);
