# Game club play counter

## Layout
The repository mirrors the server.

    counter/              private: config.php, src/
    public_html/counter/  web root of counter.example.com: api/, website
    sql/  docs/  web/     repository only (web/ = TypeScript source)

## Setup
1. Run `sql/001_init.sql` once (phpMyAdmin > Import).
2. Copy `counter/config.example.php` to `counter/config.php` and fill it in.
3. Upload `counter/` to `/counter` and `public_html/counter/` to `/public_html/counter`.

Database user privileges: `SELECT`, `INSERT`, `UPDATE`. Run SQL scripts with an
account that may create tables.

## API
Base address: `https://counter.example.com/api` (replace `counter.example.com` with your own domain, as set in `site_url` in `config.php`). Full specification: `docs/openapi.yaml`.

| Endpoint | Needs | Purpose |
|---|---|---|
| `POST add_game.php` | secret | Add or rename a game, mark it owned, get its UUID and QR link |
| `POST remove_game.php` | secret | Mark a game as not owned (history is kept) |
| `GET game.php` | game UUID | Name and status of a game |
| `POST play.php` | game UUID | Count a play (at most one per game per 5 minutes) |

## Examples (Windows Cmd)
    curl -X POST https://counter.example.com/api/add_game.php -d "{\"game\":13,\"name\":\"CATAN\",\"secret\":\"YOUR_SECRET\"}"
    curl -X POST https://counter.example.com/api/remove_game.php -d "{\"game\":13,\"secret\":\"YOUR_SECRET\"}"
    curl "https://counter.example.com/api/game.php?game=13&key=YOUR_UUID"
    curl -X POST https://counter.example.com/api/play.php -d "{\"game\":13,\"key\":\"YOUR_UUID\"}"

The QR link points to `game.html`, which has not been built yet.
