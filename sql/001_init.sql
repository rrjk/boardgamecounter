-- One row per game ever added. uuid is permanent: it is printed in QR codes.
CREATE TABLE games (
    bgg_id INT UNSIGNED NOT NULL PRIMARY KEY,
    name   VARCHAR(200) NOT NULL,
    uuid   CHAR(36) CHARACTER SET ascii NOT NULL UNIQUE,
    owned  TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One row per recorded play. Statistics are calculated from these rows.
CREATE TABLE plays (
    id        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    bgg_id    INT UNSIGNED NOT NULL,
    played_at DATETIME NOT NULL COMMENT 'UTC',
    KEY idx_game_time (bgg_id, played_at),
    KEY idx_time (played_at),
    CONSTRAINT fk_plays_game FOREIGN KEY (bgg_id) REFERENCES games (bgg_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
