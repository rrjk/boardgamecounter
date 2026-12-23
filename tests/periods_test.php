<?php
// Run: php tests/periods_test.php
declare(strict_types=1);
require __DIR__ . '/../counter/src/periods.php';

/** Prints an error and exits if the two values differ. */
function check(mixed $expected, mixed $actual, string $what): void
{
    if ($expected !== $actual) {
        echo "FAIL $what: " . json_encode($actual) . "\n";
        exit(1);
    }
}

$utc = fn (DateTimeImmutable $d): string => $d->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i');

check(['year' => 2026, 'number' => 53], period_of('week', new DateTimeImmutable('2027-01-01 12:00 UTC')), 'ISO week-year');
check('2026-12-27 23:00', $utc(period_bounds('week', 2026, 53)[0]), 'week 53 start');
check(null, period_bounds('week', 2027, 53), 'missing week 53');
check('2026-03-31 22:00', $utc(period_bounds('month', 2026, 3)[1]), 'summer time');
check(['year' => 2027, 'number' => 1], period_of('month', new DateTimeImmutable('2026-12-31 23:30 UTC')), 'Dutch midnight');
echo "All period tests passed\n";
