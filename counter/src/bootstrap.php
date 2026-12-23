<?php
declare(strict_types=1);

/*
 * Shared code for all endpoints: error handling, JSON responses,
 * configuration, database access and request validation.
 * This file must not be reachable from the web.
 */

// Never show PHP errors to visitors: they can reveal paths or database details.
ini_set('display_errors', '0');

// Last resort for uncaught errors: log the details, return a generic message.
set_exception_handler(function (Throwable $e): void {
    error_log((string) $e);
    respond(500, ['error' => 'Internal server error']);
});

/**
 * Sends a JSON response and ends the script.
 *
 * @param int   $status HTTP status code, e.g. 200 or 404.
 * @param array $body   Data to encode as the JSON response body.
 * @return never        Execution stops here.
 * @throws JsonException If the data cannot be encoded.
 */
function respond(int $status, array $body): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    // Responses reflect the current database state, so they must not be cached.
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Returns the settings from config.php. Takes no arguments.
 *
 * @return array Keys as listed in config.example.php.
 */
function config(): array
{
    // The static variable makes sure the file is loaded only once per request.
    static $config;
    return $config ??= require __DIR__ . '/../config.php';
}

/**
 * Returns the database connection, opening it on first use. Takes no arguments.
 *
 * @return PDO Shared connection for the current request.
 * @throws PDOException If the connection fails.
 */
function db(): PDO
{
    // Errors throw exceptions, rows are returned by column name, and the
    // database itself prepares statements (no emulation in PHP).
    static $pdo;
    return $pdo ??= new PDO(config()['db_dsn'], config()['db_user'], config()['db_password'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
}

/**
 * Ends the script unless the request uses the expected method and, if
 * required by the configuration, HTTPS.
 *
 * @param string $method Required HTTP method, "GET" or "POST".
 * @return void
 */
function require_method(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        header("Allow: $method");
        respond(405, ['error' => "Use $method"]);
    }
    if (config()['require_https'] && in_array($_SERVER['HTTPS'] ?? '', ['', 'off'], true)) {
        respond(403, ['error' => 'HTTPS required']);
    }
}

/**
 * Checks that the request is a POST with a JSON body. Takes no arguments;
 * reads the current HTTP request.
 *
 * @return array The decoded JSON body. Invalid requests end the script.
 */
function json_post_request(): array
{
    require_method('POST');
    // php://input is the raw request body; $_POST is not filled for JSON.
    $body = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($body)) {
        respond(400, ['error' => 'Body must be a JSON object']);
    }
    return $body;
}

/**
 * Guards the administrative endpoints: a JSON POST that contains the correct
 * secret. Takes no arguments.
 *
 * @return array The decoded JSON body, including the "secret" field.
 */
function admin_request(): array
{
    $body = json_post_request();
    // An empty or short configured secret disables these endpoints.
    // hash_equals() compares in constant time, so response timing leaks
    // nothing about how much of a guessed secret was right.
    $expected = config()['admin_secret'];
    $given = $body['secret'] ?? null;
    if (strlen($expected) < 20 || !is_string($given) || !hash_equals($expected, $given)) {
        respond(403, ['error' => 'Not allowed']);
    }
    return $body;
}

/**
 * Reads and validates the game's UUID from the "key" field.
 *
 * @param array $input Decoded JSON body or query parameters.
 * @return string      The UUID. If missing or malformed, ends with status 400.
 */
function require_key(array $input): string
{
    $key = $input['key'] ?? null;
    if (!is_string($key) || !preg_match('/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/iD', $key)) {
        respond(400, ['error' => '"key" must be a UUID']);
    }
    return $key;
}

/**
 * Reads and validates the game code from a request body.
 *
 * @param array $body Decoded JSON request body.
 * @return int        The BoardGameGeek ID from the "game" field. If it is
 *                    missing or invalid, the script ends with status 400.
 */
function require_game_id(array $body): int
{
    $id = $body['game'] ?? null;
    // Must be a JSON number (not "13") that fits an INT UNSIGNED column.
    if (!is_int($id) || $id < 1 || $id > 4294967295) {
        respond(400, ['error' => '"game" must be a positive number']);
    }
    return $id;
}

/**
 * Generates a random (version 4) UUID, used as the key in a game's QR link.
 * Takes no arguments.
 *
 * @return string 36 characters: 8-4-4-4-12 hexadecimal digits.
 */
function uuid4(): string
{
    $b = random_bytes(16);
    // Set the version (4) and variant bits that the UUID standard prescribes.
    $b[6] = chr((ord($b[6]) & 0x0f) | 0x40);
    $b[8] = chr((ord($b[8]) & 0x3f) | 0x80);
    // 32 hex characters, split in blocks of 4 and joined with dashes.
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($b), 4));
}

/**
 * Ends the script unless the body contains the club's member code.
 *
 * @param array $body Decoded JSON request body.
 * @return void
 */
function require_member(array $body): void
{
    $expected = config()['member_code'] ?? '';
    $given = $body['code'] ?? null;
    // A missing or short configured code disables access.
    if (strlen($expected) < 12 || !is_string($given) || !hash_equals($expected, $given)) {
        sleep(1); // slows down guessing
        respond(403, ['error' => 'Wrong member code']);
    }
}
