import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import "./PlaylistPages.css";

export default function PlaylistDetail() {
  const { id } = useParams(); // the "1" in /playlists/1
  const [playlist, setPlaylist] = useState(null);
  const [current, setCurrent] = useState(0); // which video is playing
  const [error, setError] = useState("");

  // Load the playlist from the server route
  useEffect(() => {
    fetch(`/api/playlists/${id}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setPlaylist(data);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p role="alert">{error}</p>;
  if (!playlist) return <p>Loading playlist...</p>;

  const video = playlist.videos[current];

  return (
    <div className="playlist-page">
      <h1>{playlist.title}</h1>
      <p>By {playlist.userName}</p>
      <p>{playlist.description}</p>

      {/* YouTube player for the selected video */}
      {video && (
        <iframe
          width="100%"
          height="450"
          src={`https://www.youtube.com/embed/${video.youtubeVideoId}`}
          title={video.title}
          allowFullScreen
        />
      )}

      {/* Video list: click one to play it */}
      <ol>
        {playlist.videos.map((v, index) => (
          <li key={v.youtubeVideoId}>
            <button type="button" onClick={() => setCurrent(index)}>
              <img src={v.thumbnailUrl} alt="" width="120" />
              {v.title} ({v.channelTitle})
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
