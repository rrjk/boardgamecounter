<?php
/*
 * POST stats.php
 * Plays per owned game in a period, including games with no plays.
 * JSON body: "code" (member code), "period" (week|month|year|all), and
 * optionally "year" and "number". Without "year" the current period is used.
 */
declare(strict_types=1);
require __DIR__ . '/../../../counter/src/bootstrap.php';
require __DIR__ . '/../../../counter/src/periods.php';

$body = json_post_request();
require_member($body);

$period = $body['period'] ?? null;
if (!in_array($period, ['week', 'month', 'year', 'all'], true)) {
    respond(400, ['error' => '"period" must be week, month, year or all']);
}

$result = ['period' => $period];
// Defaults cover every play, for "all".
$from = '1000-01-01 00:00:00';
$to = '9999-12-31 00:00:00';

if ($period !== 'all') {
    $now = new DateTimeImmutable('now');
    $wanted = isset($body['year']) ? $body : period_of($period, $now);
    $year = $wanted['year'] ?? null;
    $number = $period === 'year' ? 0 : ($wanted['number'] ?? null);
    $bounds = is_int($year) && is_int($number) ? period_bounds($period, $year, $number) : null;
    if ($bounds === null) {
        respond(400, ['error' => 'No such period']);
    }
    [$start, $end] = $bounds;
    $utc = new DateTimeZone('UTC');
    $from = $start->setTimezone($utc)->format('Y-m-d H:i:s');
    $to = $end->setTimezone($utc)->format('Y-m-d H:i:s');

    $result += period_of($period, $start) + [
        'from'     => $start->format('Y-m-d'),
        'to'       => $end->modify('-1 day')->format('Y-m-d'),
        'previous' => period_of($period, $start->modify('-1 day')),
        // There is no next period if it has not started yet.
        'next'     => $end <= $now ? period_of($period, $end) : null,
    ];
}

$query = db()->prepare(
    'SELECT g.bgg_id, g.name, COUNT(p.id) AS plays
     FROM games g
     LEFT JOIN plays p ON p.bgg_id = g.bgg_id AND p.played_at >= ? AND p.played_at < ?
     WHERE g.owned = 1
     GROUP BY g.bgg_id, g.name
     ORDER BY plays DESC, g.name'
);
$query->execute([$from, $to]);

// Game UUIDs are deliberately not included.
$result['games'] = array_map(
    fn (array $row): array => [
        'game'  => (int) $row['bgg_id'],
        'name'  => $row['name'],
        'plays' => (int) $row['plays'],
    ],
    $query->fetchAll()
);
respond(200, $result);
