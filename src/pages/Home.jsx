import SearchBar from "../components/SearchBar";
import PlaylistGrid from "../components/PlaylistGrid";
import {useEffect, useState} from "react";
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
        if (!request.signal.aborted) setPlaylists(data);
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

    try {
      const response = await fetch(`/api/playlists/${playlistId}/like`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not like playlist.");

      setPlaylists((currentPlaylists) =>
        currentPlaylists.map((playlist) =>
          playlist.id === playlistId
            ? { ...playlist, likesCount: result.likesCount }
            : playlist
        )
      );
    } catch (likeError) {
      setError(likeError.message);
    } finally {
      setLikingPlaylistId(null);
    }
  }

  return (
    <div className="playlist-page">
      <header>
        <h1>Browse Playlists</h1>
        <p>Explore playlists shared by ChimeIn users.</p>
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
