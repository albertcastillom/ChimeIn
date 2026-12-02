
export default function SearchBar({value, onChange}) {
  return (
    <div className="search-bar">
      <label htmlFor="playlist-search">Search Playlists:</label>
      <input
        type="text"
        id="playlist-search"
        placeholder="Search for playlists..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
