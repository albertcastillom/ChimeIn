import { Link } from "react-router-dom";

export default function PlaylistCard({ playlist, onLike, isLiking }) {
  const playlistUrl = `/playlists/${playlist.id}`;

  return (
    // The card is a plain div. Only the image and title are links,
    // so clicking the like button never opens the playlist page.
    <div className="playlist-card">
      <Link to={playlistUrl}>
        <img
          src={playlist.imageUrl}
          alt={playlist.title}
          className="playlist-card-image"
        />
      </Link>
      <div className="playlist-card-content">
        <h3 className="playlist-title">
          <Link to={playlistUrl}>{playlist.title}</Link>
        </h3>
        {playlist.userName && (
          <p className="playlist-author">By {playlist.userName}</p>
        )}
        <p className="playlist-description">{playlist.description}</p>
        {onLike && (
          <button
            className="playlist-like-button"
            type="button"
            onClick={() => onLike(playlist.id)}
            disabled={isLiking}
            aria-label={`${playlist.liked ? "Unlike" : "Like"} ${playlist.title}`}
          >
            <span aria-hidden="true">{playlist.liked ? "♥" : "♡"}</span>
            <span>{playlist.likesCount ?? 0}</span>
          </button>
        )}
      </div>
    </div>
  );
}
