import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import PlaylistComments from "../components/PlaylistComments.jsx";
import { supabase } from "../supabase.js";
import "./PlaylistPages.css";

export default function PlaylistDetail() {
  const { id } = useParams(); // the "1" in /playlists/1
  const [playlist, setPlaylist] = useState(null);
  const [current, setCurrent] = useState(0); // which video is playing
  const [error, setError] = useState("");
  const [likeError, setLikeError] = useState("");
  const [isLiking, setIsLiking] = useState(false);

  // Load the playlist from the server route
  useEffect(() => {
    const request = new AbortController();

    async function loadPlaylist() {
      try {
        const response = await fetch(`/api/playlists/${id}`, {
          signal: request.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load playlist.");

        let liked = false;
        const session = supabase && (await supabase.auth.getSession()).data.session;
        if (session) {
          const likedResponse = await fetch("/api/playlists/liked", {
            headers: { Authorization: `Bearer ${session.access_token}` },
            signal: request.signal,
          });
          if (likedResponse.ok) {
            const likedIds = await likedResponse.json();
            liked = likedIds.some((playlistId) => String(playlistId) === String(id));
          }
        }

        if (!request.signal.aborted) setPlaylist({ ...data, liked, canComment: Boolean(session) });
      } catch (loadError) {
        if (!request.signal.aborted) setError(loadError.message);
      }
    }

    loadPlaylist();
    return () => request.abort();
  }, [id]);

  async function likePlaylist() {
    setLikeError("");

    if (!supabase) {
      setLikeError("Sign-in is currently unavailable.");
      return;
    }

    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !data.session) {
      setLikeError("Sign in to like playlists.");
      return;
    }

    setIsLiking(true);
    const flipLike = (currentPlaylist) => ({
      ...currentPlaylist,
      liked: !currentPlaylist.liked,
      likesCount:
        (currentPlaylist.likesCount ?? 0) + (currentPlaylist.liked ? -1 : 1),
    });
    setPlaylist(flipLike);

    try {
      const response = await fetch(`/api/playlists/${id}/like`, {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not like playlist.");

      setPlaylist((currentPlaylist) => ({
        ...currentPlaylist,
        liked: result.liked,
        likesCount: result.likesCount,
      }));
    } catch (actionError) {
      setPlaylist(flipLike);
      setLikeError(actionError.message);
    } finally {
      setIsLiking(false);
    }
  }

  if (error) return <p role="alert">{error}</p>;
  if (!playlist) return <p>Loading playlist...</p>;

  const video = playlist.videos[current];

  return (
    <div className="playlist-page">
      <h1>{playlist.title}</h1>
      <div className="playlist-details-meta">
        <p className="playlist-author">By {playlist.userName}</p>
        <button
          className="playlist-like-button"
          type="button"
          onClick={likePlaylist}
          disabled={isLiking}
          aria-label={`${playlist.liked ? "Unlike" : "Like"} ${playlist.title}`}
        >
          <span aria-hidden="true">{playlist.liked ? "♥" : "♡"}</span>
          <span>{playlist.likesCount ?? 0}</span>
        </button>
      </div>
      {likeError && <p role="alert">{likeError}</p>}
      <p className="playlist-description">{playlist.description}</p>
      {/* YouTube player for the selected video */}
      {video && (
        <iframe
          className="video-player"
          width="100%"
          height="450"
          src={`https://www.youtube.com/embed/${video.youtubeVideoId}`}
          title={video.title}
          allowFullScreen
        />
      )}

      {/* Video list: click one to play it */}
      <ol className="video-list">
        {playlist.videos.map((v, index) => (
          <li key={v.youtubeVideoId}>
            <button
              type="button"
              className="video-item"
              onClick={() => setCurrent(index)}
            >
              <img className="video-thumb" src={v.thumbnailUrl} alt="" width="120" /> 
              <span className="video-text">                                
                <strong>{v.title}</strong>
                <span className="video-channel">{v.channelTitle}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <PlaylistComments key={playlist.id} playlistId={playlist.id} canComment={playlist.canComment} />
    </div>
  );
}
