-- Migration 002: Add user profile avatar URL support

ALTER TABLE users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT '';

UPDATE users
SET avatar_url = '/src/assets/images/avatar_clara_vance_1797423079463.jpg'
WHERE email = 'clara@folioandink.org' AND avatar_url = '';

UPDATE users
SET avatar_url = '/src/assets/images/avatar_julian_mercer_1797423078943.jpg'
WHERE email = 'julian@folioandink.org' AND avatar_url = '';

UPDATE users
SET avatar_url = '/src/assets/images/avatar_sora_takahashi_1797423080834.jpg'
WHERE email = 'sora@folioandink.org' AND avatar_url = '';
