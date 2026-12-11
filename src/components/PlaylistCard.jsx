import { Link } from "react-router-dom";

export default function PlaylistCard({playlist, onLike, isLiking}) {
  return (
    // The whole card is now a link to /playlists/<id>
    <Link to={`/playlists/${playlist.id}`} className="playlist-card">
      <img
        src={playlist.imageUrl}
        alt={playlist.title}
        className="playlist-card-image"
      />
      <div className="playlist-card-content">
        <h3 className="playlist-title">{playlist.title}</h3>
        <p className="playlist-description">{playlist.description}</p>
        {onLike && (
          <button
            className="playlist-like-button"
            type="button"
            onClick={() => onLike(playlist.id)}
            disabled={isLiking}
            aria-label={`Like ${playlist.title}`}
          >
            <span aria-hidden="true">♡</span>
            <span>{playlist.likesCount ?? 0}</span>
          </button>
        )}
      </div>
    </Link>
  )
}
