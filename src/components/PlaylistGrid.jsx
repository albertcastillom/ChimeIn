import PlaylistCard from './PlaylistCard'

export default function PlaylistGrid({playlists, onLike, likingPlaylistId}) {
    if (!playlists || playlists.length === 0) {
        return <p className='playlist-empty'>No playlists available.</p>;
    }

  return (
    <div className='playlist-grid'>
        {playlists.map((playlist) => (     
            <PlaylistCard
              key={playlist.id}
              playlist={playlist}
              onLike={onLike}
              isLiking={likingPlaylistId === playlist.id}
            />
        ))}
    </div>
  )
}
