import PlaylistGrid from "../components/PlaylistGrid"
import {mockPlaylists} from "../mockData/mockPlaylists"
import { Link } from "react-router-dom"
import "./PlaylistPages.css"

export default function Playlists() {

  return (
    <div className="playlist-page">
      <h1>Your playlists</h1>
      <p>Collect the tracks you love and keep your ideas together.</p>
      <Link to="/upload" className="header-btn new-playlist-link">New Playlist</Link>

      <h2>All playlists</h2>

      <PlaylistGrid playlists={mockPlaylists} />

    </div>
  )
}
