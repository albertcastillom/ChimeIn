import SearchBar from "../components/SearchBar";
import PlaylistGrid from "../components/PlaylistGrid";
import {mockPlaylists} from "../mockData/mockPlaylists";

import {useState} from "react";
import "./PlaylistPages.css";

export default function Home() {
  const [searchTerm, setSearchTerm] = useState("");

  return (
    <div className="playlist-page">
      <header>
        <h1>Browse Popular Playlists</h1>
        <p>Explore the most trending playlists from users.</p>
      </header>

      <SearchBar value={searchTerm} onChange={setSearchTerm} />

      <h2>Discover Playlists</h2>

      <PlaylistGrid playlists={mockPlaylists.filter(playlist =>
        playlist.title.toLowerCase().includes(searchTerm.toLowerCase())
      )} />

    </div>
  );
}
