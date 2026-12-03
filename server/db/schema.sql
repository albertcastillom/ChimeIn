-- Chime In: YouTube playlist-sharing schema (2026-12-03)
-- Replaces the song/album/contributor tables from the music-info version.
-- Run in the Supabase SQL editor. The DROP lines delete those old tables and their data.
 
DROP TABLE IF EXISTS playlist_song, song_contributor, song_info, song, contributor, album;
 
-- playlist table from the old schema is kept as-is:
-- id, name, author_name, date_created, description, cover_url, is_public
 
CREATE TABLE IF NOT EXISTS video (
  id            SERIAL PRIMARY KEY,
  youtube_id    VARCHAR(20) NOT NULL UNIQUE,  -- the "dQw4w9WgXcQ" part of a YouTube link
  title         VARCHAR(200) NOT NULL,
  channel_name  VARCHAR(100),
  thumbnail_url VARCHAR(300)
);
 
CREATE TABLE IF NOT EXISTS playlist_video (
  playlist_id INTEGER NOT NULL REFERENCES playlist(id) ON DELETE CASCADE,
  video_id    INTEGER NOT NULL REFERENCES video(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  PRIMARY KEY (playlist_id, video_id)
);
 
ALTER TABLE video          ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlist_video ENABLE ROW LEVEL SECURITY;