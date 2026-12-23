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

The QR link points to `game.html`, the phone page that counts a play.

## Local development (Windows)
Needs XAMPP and Node.js LTS.

1. Start MySQL in the XAMPP control panel (start Apache too, for phpMyAdmin).
2. In phpMyAdmin (http://localhost/phpmyadmin) create a database `club` and import `sql/001_init.sql`.
3. Copy `counter/config.example.php` to `counter/config.php`. Set `db_dsn` with `dbname=club`,
   `db_user` to `root`, `db_password` to empty, `require_https` to `false`,
   `site_url` to `http://localhost:5173` and choose an `admin_secret`.
4. In the repository root: `C:\xampp\php\php.exe -S localhost:8000 -t public_html/counter`
5. In a second window: `cd web`, `npm install`, `npm run dev`

## Deploy the website
Run `npm run build` in `web/` and upload the contents of `web/dist/` to
`/public_html/counter`, next to `api/`.

Your local `config.php` must not be uploaded over the server's one.

## Formatting and caching
In `web/`, `npm run format` formats the code with Prettier and `npm run format:check` only checks it.

Vite adds a content hash to the files in `dist/assets/`. `web/public/.htaccess` is copied into
the build and stops browsers from using outdated HTML. It is a hidden file: upload it too.
You may delete the old `assets/` folder on the server before uploading a new build.

## Statistics
Set `member_code` (at least 12 characters) in `config.php`, then open `stats.html`.
`POST stats.php` returns plays per owned game. Test the period logic with `php tests/periods_test.php`.
