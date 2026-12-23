<?php
declare(strict_types=1);

const CLUB_TIMEZONE = 'Europe/Amsterdam';

/**
 * Calculates a period in Dutch time.
 *
 * @param string $period "week" (ISO), "month" or "year".
 * @param int    $year   Calendar year, or the ISO week-year for weeks.
 * @param int    $number ISO week or month; ignored for "year".
 * @return array{0: DateTimeImmutable, 1: DateTimeImmutable}|null
 *         Start (included) and end (excluded), or null if the period does not exist.
 */
function period_bounds(string $period, int $year, int $number): ?array
{
    if ($year < 2000 || $year > 2100) {
        return null;
    }
    $zero = new DateTimeImmutable('2000-01-01 00:00:00', new DateTimeZone(CLUB_TIMEZONE));
    if ($period === 'year') {
        $start = $zero->setDate($year, 1, 1);
        return [$start, $start->modify('+1 year')];
    }
    if ($period === 'month' && $number >= 1 && $number <= 12) {
        $start = $zero->setDate($year, $number, 1);
        return [$start, $start->modify('+1 month')];
    }
    if ($period === 'week' && $number >= 1 && $number <= 53) {
        $start = $zero->setISODate($year, $number);
        // Week 53 only exists in some years; otherwise PHP rolls into the next one.
        if ((int) $start->format('W') !== $number) {
            return null;
        }
        return [$start, $start->modify('+1 week')];
    }
    return null;
}

/**
 * Names the period that contains a moment.
 *
 * @param string            $period "week", "month" or "year".
 * @param DateTimeImmutable $moment Any moment; converted to Dutch time.
 * @return array{year: int, number?: int}
 */
function period_of(string $period, DateTimeImmutable $moment): array
{
    $local = $moment->setTimezone(new DateTimeZone(CLUB_TIMEZONE));
    return match ($period) {
        'week'  => ['year' => (int) $local->format('o'), 'number' => (int) $local->format('W')],
        'month' => ['year' => (int) $local->format('Y'), 'number' => (int) $local->format('n')],
        default => ['year' => (int) $local->format('Y')],
    };
}
