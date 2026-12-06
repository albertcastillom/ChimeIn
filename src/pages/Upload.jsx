import UploadPlaylist from "../components/UploadPlaylist"
import "./PlaylistPages.css"

export default function Upload() {
  return (
    <div className="playlist-page">
      <h1>Upload a Playlist</h1>
      <UploadPlaylist />
    </div>
  )
}
