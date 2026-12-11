-- Keep existing calendars visually consistent after replacing the legacy themes.
-- ny → Midnight Gold Fireworks; valentine → Wish Lantern Garden.
UPDATE calendars SET theme_id = 'midnight-gold-fireworks' WHERE theme_id = 'ny';
UPDATE calendars SET theme_id = 'wish-lantern-garden' WHERE theme_id = 'valentine';
