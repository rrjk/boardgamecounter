<?php
declare(strict_types=1);
/*
 * POST remove_game.php
 * Marks a game as no longer owned.
 * JSON body: "game" (BGG ID, number), "secret".
 * Returns 404 for a game that was never added.
 */
require __DIR__ . '/../../../counter/src/bootstrap.php';

$id = require_game_id(admin_request());

// Look the game up first: an UPDATE that changes nothing also affects 0 rows.
$query = db()->prepare('SELECT name FROM games WHERE bgg_id = ?');
$query->execute([$id]);
$name = $query->fetchColumn();
if ($name === false) {
    respond(404, ['error' => 'Unknown game']);
}

// Play history is kept; the game is only marked as no longer owned.
db()->prepare('UPDATE games SET owned = 0 WHERE bgg_id = ?')->execute([$id]);

respond(200, ['game' => $id, 'name' => $name, 'owned' => false]);
