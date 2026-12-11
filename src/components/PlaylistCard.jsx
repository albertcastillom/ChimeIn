import { Link } from "react-router-dom";

export default function PlaylistCard({playlist}) {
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
      </div>
    </Link>
  )
}
