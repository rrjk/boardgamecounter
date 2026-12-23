<?php
// Copy to config.php and fill in. Never commit config.php.
// db_*: database login. site_url: base of QR links. require_https: false only for local tests.
return [
    'db_dsn'        => 'mysql:host=localhost;dbname=CHANGE_ME;charset=utf8mb4',
    'db_user'       => 'CHANGE_ME',
    'db_password'   => 'CHANGE_ME',
    // At least 20 characters. Generate: php -r "echo bin2hex(random_bytes(32));"
    'admin_secret'  => '',
    'site_url'      => 'https://counter.example.com',
    'require_https' => true,
];
