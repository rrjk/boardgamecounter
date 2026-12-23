<?php
/*
 * POST play.php
 * Records one play of a game, at most once per 5 minutes per game.
 * JSON body: "game" (BGG ID, number), "key" (the game's UUID).
 * 201 = counted, 200 = already counted, 404 = unknown, 409 = not owned.
 */
declare(strict_types=1);
require __DIR__ . '/../../../counter/src/bootstrap.php';

$body = json_post_request();
$id = require_game_id($body);
$key = require_key($body);

// An early exit inside the transaction is rolled back automatically.
$pdo = db();
$pdo->beginTransaction();

// FOR UPDATE locks this game's row until commit, so simultaneous taps are
// handled one after the other and cannot both be counted.
$query = $pdo->prepare('SELECT name, owned FROM games WHERE bgg_id = ? AND uuid = ? FOR UPDATE');
$query->execute([$id, $key]);
$game = $query->fetch();
if ($game === false) {
    respond(404, ['error' => 'Unknown game']);
}
if (!$game['owned']) {
    respond(409, ['error' => 'Game is no longer owned']);
}

$query = $pdo->prepare(
    'SELECT 1 FROM plays
     WHERE bgg_id = ? AND played_at > UTC_TIMESTAMP() - INTERVAL 5 MINUTE LIMIT 1'
);
$query->execute([$id]);
$counted = $query->fetchColumn() === false;

if ($counted) {
    $pdo->prepare('INSERT INTO plays (bgg_id, played_at) VALUES (?, UTC_TIMESTAMP())')
        ->execute([$id]);
}
$pdo->commit();

respond($counted ? 201 : 200, ['game' => $id, 'name' => $game['name'], 'counted' => $counted]);
