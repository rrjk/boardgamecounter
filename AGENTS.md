# Instructions for AI assistants

## Project
Play counter for a board game club. A QR code per game (BoardGameGeek ID plus a
UUID) opens `game.html`, where one tap counts a play. Members view statistics.
See `README.md` for setup and `docs/openapi.yaml` for the API.

## Working with the maintainer
- Ask when something is unclear, and explain recommendations.
- For new features, discuss the design and agree on a plan before coding.
- Prefer simple solutions.
- Provide a commit message when asked.

## Fixed decisions
- Backend: plain PHP with PDO, no framework. MariaDB 10.6.
- Hosting: Vimexx shared hosting. Private files in `/counter`, web files in
  `/public_html/counter`. The repository mirrors this.
- Frontend: TypeScript (never plain JavaScript), Lit, Vite, npm. One HTML page
  per screen, with one top-level component per page.
- Local development on Windows with XAMPP. Command examples must work in Cmd.
- Code and UI are in English.
- No personal data is stored. A play is only "this game was played".
- Expansions are ignored.
- Periods: ISO weeks, calendar months and years, in Europe/Amsterdam.
  `played_at` is stored in UTC.
- A repeat play of a game within 5 minutes is not counted.
- Game UUIDs are permanent (printed on QR codes) and never listed publicly.
- Removed games are marked not owned; play history is kept.
- Statistics need the member code; adding and removing games needs the admin secret.
- The database user only needs SELECT, INSERT and UPDATE.

## Code conventions
- JSDoc (TypeScript) and docblocks (PHP) for all functions and classes, plus
  comments where useful.
- Prettier, configured in `web/package.json`: `singleQuote`, `arrowParens: avoid`,
  otherwise defaults.
- API responses are checked with type guards (`web/src/api/guards.ts`).
- Built assets have content hashes.
- Keep `docs/openapi.yaml` and `README.md` up to date with changes.

## Never commit
- `counter/config.php` or `config.deploy.php` (keep both in every `.gitignore`).
- The real domain name, secrets or codes. Use `counter.example.com`.

## Checks
- In `web/`: `npm run format:check` and `npm run build`
- `php tests/periods_test.php`

## Status and ideas
Done: add/remove game, record play, game page, statistics per period.
Later: trends, unplayed games view, single game history, admin page, QR sheet,
BGG collection sync (needs an API token).
