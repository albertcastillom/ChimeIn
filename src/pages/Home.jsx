import SearchBar from "../components/SearchBar";
import PlaylistGrid from "../components/PlaylistGrid";
import { useEffect, useState } from "react";
import { supabase } from "../supabase.js";
import "./PlaylistPages.css";

export default function Home() {
  const [searchTerm, setSearchTerm] = useState("");
  const [playlists, setPlaylists] = useState(null);
  const [error, setError] = useState("");
  const [likingPlaylistId, setLikingPlaylistId] = useState(null);

  useEffect(() => {
    const request = new AbortController();

    async function loadPlaylists() {
      try {
        const response = await fetch("/api/playlists/public", { signal: request.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load playlists.");
        // If signed in, ask the server which playlists you've liked.
        let likedIds = [];
        const session = supabase && (await supabase.auth.getSession()).data.session;
        if (session) {
          const likedResponse = await fetch("/api/playlists/liked", {
            headers: { Authorization: `Bearer ${session.access_token}` },
            signal: request.signal,
          });
          if (likedResponse.ok) likedIds = (await likedResponse.json()).map(String);
        }
        const withLiked = data.map((playlist) => ({
          ...playlist,
          liked: likedIds.includes(String(playlist.id)),
        }));
        if (!request.signal.aborted) setPlaylists(withLiked);
      } catch (error) {
        if (!request.signal.aborted) setError(error.message);
      }
    }

    loadPlaylists();
    return () => request.abort();
  }, []);

  async function likePlaylist(playlistId) {
    setError("");

    if (!supabase) {
      setError("Sign-in is currently unavailable.");
      return;
    }

    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !data.session) {
      setError("Sign in to like playlists.");
      return;
    }

    setLikingPlaylistId(playlistId);

    // Optimistic update: flip the heart and count now, before the server answers.
    const flip = (playlist) =>
      playlist.id === playlistId
        ? {
          ...playlist,
          liked: !playlist.liked,
          likesCount: (playlist.likesCount ?? 0) + (playlist.liked ? -1 : 1),
        }
        : playlist;
    setPlaylists((current) => current.map(flip));

    try {
      const response = await fetch(`/api/playlists/${playlistId}/like`, {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not like playlist.");

      // Replace our guess with the server's real numbers.
      setPlaylists((current) =>
        current.map((playlist) =>
          playlist.id === playlistId
            ? { ...playlist, liked: result.liked, likesCount: result.likesCount }
            : playlist
        )
      );
    } catch (likeError) {
      setPlaylists((current) => current.map(flip)); // undo the guess
      setError(likeError.message);
    } finally {
      setLikingPlaylistId(null);
    }
  }

  return (
    <div className="playlist-page">
      <header>
        <h1>Browse Playlists</h1>
        <p>
          ChimeIn is a social playlist-sharing community built around the media
          people love. Create and share collections of videos, music, tutorials,
          podcasts, and more. Explore playlists from other
          users, save your favorites, and discover something worth watching or
          listening to next.
        </p>
      </header>

      <SearchBar value={searchTerm} onChange={setSearchTerm} />

      <h2>Discover Playlists</h2>

      {error && <p role="alert">{error}</p>}
      {!error && playlists === null && <p role="status">Loading playlists...</p>}
      {playlists && <PlaylistGrid
        playlists={playlists.filter(playlist =>
          playlist.title.toLowerCase().includes(searchTerm.toLowerCase())
        )}
        onLike={likePlaylist}
        likingPlaylistId={likingPlaylistId}
      />}

    </div>
  );
}
