import PlaylistGrid from "../components/PlaylistGrid"
import {mockPlaylists} from "../mockData/mockPlaylists"
import { useNavigate } from "react-router-dom"

export default function Playlists() {

  const navigate = useNavigate();

  return (
    <div className="playlist-container">
      <h1>Your playlists</h1>
      <p>Collect the tracks you love and keep your ideas together.</p>
      <button onClick={() => navigate('/upload')} >New Playlist</button>

      <div className="playlists-title-filter">
        <h3>All playlists</h3>
        <button className="filter-button">Filter</button>
      </div>

      <PlaylistGrid playlists={mockPlaylists} />

    </div>
  )
}
