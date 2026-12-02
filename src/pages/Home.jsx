import SearchBar from "../components/SearchBar";
import PlaylistGrid from "../components/PlaylistGrid";
import {mockPlaylists} from "../mockData/mockPlaylists";

import {useState} from "react";

export default function Home() {
  const [searchTerm, setSearchTerm] = useState("");

  return (
    <div className="home-container">
      <header>
        <h1>Browse Popular Playlists</h1>
        <p>Explore the most trending playlists from users.</p>
      </header>

      <SearchBar value={searchTerm} onChange={setSearchTerm} />

      <div className="playlistcards-title-filter">
        <h3>Discover Playlists</h3>
        <button className="filter-button">Filter</button>
      </div>

      <PlaylistGrid playlists={mockPlaylists.filter(playlist =>
        playlist.title.toLowerCase().includes(searchTerm.toLowerCase())
      )} />

    </div>
  );
}
