-- Chime In database schema (PostgreSQL / Supabase)
-- Matches section 6 of the proposal ("Music App Database Schema").
-- Names are snake_case because Postgres lowercases names (albumId -> album_id).
-- Columns marked "-- form" come from the upload form, and "-- task 1" from the
-- proposal's create-playlist use case. They are not in the diagram.
--
-- IF NOT EXISTS makes this safe to run again: existing tables and data are kept.
-- Tables are in order: a table must exist before another table can reference it.

CREATE TABLE IF NOT EXISTS album (
  id            SERIAL PRIMARY KEY,
  title         VARCHAR(80) NOT NULL,
  type          VARCHAR(10),   -- album, ep, single
  album_art_url VARCHAR(200)
);

CREATE TABLE IF NOT EXISTS contributor (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS song (
  id           SERIAL PRIMARY KEY,
  title        VARCHAR(80) NOT NULL,
  album_id     INTEGER REFERENCES album(id) ON DELETE SET NULL,
  release_date DATE,
  audio_url    VARCHAR(200),
  spotify_id   VARCHAR(30),
  description  TEXT,           -- form
  cover_url    VARCHAR(200),   -- form
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS song_info (
  id               SERIAL PRIMARY KEY,
  song_id          INTEGER NOT NULL UNIQUE REFERENCES song(id) ON DELETE CASCADE,
  lyrics           TEXT,
  production_notes TEXT,
  daw_file_url     VARCHAR(200),
  bpm              SMALLINT,      -- form
  musical_key      VARCHAR(12),   -- form
  software         VARCHAR(50),   -- form
  instruments      TEXT,          -- form
  plugins          TEXT           -- form
);

-- Links a song to its artists, writers and producers through role (keeps 3NF).
CREATE TABLE IF NOT EXISTS song_contributor (
  song_id        INTEGER NOT NULL REFERENCES song(id) ON DELETE CASCADE,
  contributor_id INTEGER NOT NULL REFERENCES contributor(id) ON DELETE CASCADE,
  role           VARCHAR(20) NOT NULL DEFAULT 'artist',
  PRIMARY KEY (song_id, contributor_id, role)
);

CREATE TABLE IF NOT EXISTS playlist (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(50) NOT NULL,
  author_name  VARCHAR(30),                   -- optional, users have no accounts
  date_created DATE NOT NULL DEFAULT CURRENT_DATE,
  description  TEXT,                          -- task 1
  cover_url    VARCHAR(200),                  -- task 1
  is_public    BOOLEAN NOT NULL DEFAULT true  -- task 1
);

CREATE TABLE IF NOT EXISTS playlist_song (
  playlist_id INTEGER NOT NULL REFERENCES playlist(id) ON DELETE CASCADE,
  song_id     INTEGER NOT NULL REFERENCES song(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  PRIMARY KEY (playlist_id, song_id)
);

-- Row Level Security: blocks Supabase's public API. The Express server
-- connects as the postgres user, which is not affected.
ALTER TABLE album            ENABLE ROW LEVEL SECURITY;
ALTER TABLE contributor      ENABLE ROW LEVEL SECURITY;
ALTER TABLE song             ENABLE ROW LEVEL SECURITY;
ALTER TABLE song_info        ENABLE ROW LEVEL SECURITY;
ALTER TABLE song_contributor ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlist         ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlist_song    ENABLE ROW LEVEL SECURITY;
