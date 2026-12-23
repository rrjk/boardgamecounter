<?php
declare(strict_types=1);
/*
 * POST add_game.php
 * Adds a game, or renames it and marks it as owned again.
 * JSON body: "game" (BGG ID, number), "name" (1-200 characters), "secret".
 * Returns the game's UUID and the URL to put in its QR code.
 */
require __DIR__ . '/../../../counter/src/bootstrap.php';


// Check access first, then validate the input.
$body = admin_request();
$id = require_game_id($body);
$name = is_string($body['name'] ?? null) ? trim($body['name']) : '';
// The /u flag counts Unicode characters rather than bytes.
if (!preg_match('/^.{1,200}$/u', $name)) {
    respond(400, ['error' => '"name" must be 1 to 200 characters']);
}

// An existing game keeps its UUID, so printed QR codes stay valid.
db()->prepare(
    'INSERT INTO games (bgg_id, name, uuid, owned) VALUES (?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE name = VALUES(name), owned = 1'
)->execute([$id, $name, uuid4()]);

// Read the UUID back: for an existing game it differs from the one generated above.
$query = db()->prepare('SELECT uuid FROM games WHERE bgg_id = ?');
$query->execute([$id]);
$uuid = $query->fetchColumn();

respond(200, [
    'game' => $id,
    'name' => $name,
    'uuid' => $uuid,
    'url'  => rtrim(config()['site_url'], '/') . "/game.html?game=$id&key=$uuid",
]);
