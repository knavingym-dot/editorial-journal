-- Migration 003: Magazine sections, subtitles, image metadata, featured curation, and editor roles

ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'author';

ALTER TABLE posts ADD COLUMN subtitle TEXT NOT NULL DEFAULT '';
ALTER TABLE posts ADD COLUMN is_featured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE posts ADD COLUMN cover_alt TEXT NOT NULL DEFAULT '';
ALTER TABLE posts ADD COLUMN cover_caption TEXT NOT NULL DEFAULT '';
ALTER TABLE posts ADD COLUMN cover_credit TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_posts_is_featured ON posts(is_featured DESC, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category_created ON posts(category, created_at DESC, id DESC);

-- Designate Clara Vance as Managing Editor
UPDATE users
SET role = 'editor'
WHERE email = 'clara@folioandink.org';

-- Enrich existing initial essays with subtitles, featured status, and image metadata
UPDATE posts
SET
  subtitle = 'Concrete, pale oak, and clerestory glass remain the finest instruments ever devised for slowing down attention in an accelerated city.',
  is_featured = 1,
  cover_alt = 'Sunlit modernist oak and concrete public reading room with tall clerestory windows and long wooden study tables.',
  cover_caption = 'Morning light falling across long oak tables in a municipal reading room.',
  cover_credit = 'Folio & Ink Architectural Archive'
WHERE title = 'Rooms Built for Morning Light: Why Civic Libraries Still Matter' AND subtitle = '';

UPDATE posts
SET
  subtitle = 'Before CSS grids and variable fonts, compositors solved hierarchy through brass spacing rules, ink density, and the physical resistance of lead.',
  is_featured = 1,
  cover_alt = 'Close-up of handset metal letterpress type blocks, brass spacing rules, and fresh ink proofs on a wooden composing stone.',
  cover_caption = 'Handset lead type and brass spacing furniture locked into a composing chase.',
  cover_credit = 'Folio & Ink Print Workshop'
WHERE title = 'What Metal Type Still Teaches Us About Digital Measure and Rhythm' AND subtitle = '';

UPDATE posts
SET
  subtitle = 'At latitude fifty-eight, salt wind tests every hinge, gasket, and timber joint—offering a candid lesson in resilient engineering.',
  is_featured = 1,
  cover_alt = 'Timber-clad coastal weather observatory perched beside a basalt cliff overlooking misty northern waters.',
  cover_caption = 'The North Headland weather station tucked behind its dry-stone windbreak.',
  cover_credit = 'Sora Takahashi / Field Archive'
WHERE title = 'Notes from the North Headland: Maintaining Instruments at the Edge of the Sea' AND subtitle = '';

UPDATE posts
SET
  subtitle = 'Pressed botanical sheets from the 1920s remain immediately legible a century later because every specimen follows one transparent filing grammar.',
  is_featured = 1,
  cover_alt = 'Linen-bound archival herbarium folios with pressed botanical specimens and handwritten ink taxonomy cards.',
  cover_caption = 'A 1928 specimen folio indexed by locality, altitude, and collection date.',
  cover_credit = 'Folio & Ink Natural History Desk'
WHERE title = 'The Herbarium Method: Organizing Personal Knowledge Without Algorithmic Feeds' AND subtitle = '';
