import { useState } from 'react';

import './UploadVideo.css'


export default function UploadVideo({onAddVideo, addedVideoIds}) {

    //state variables for search query, results, loading state, and error message
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false)
    const [error, setError] = useState("")

    //function to handle search form submission
    async function handleSearch() {
        const trimmedQuery = query.trim()

        if (!trimmedQuery) {
            setError("Please enter a search query.")
            setIsSearching(false)
            return
        }

        setIsSearching(true)
        setError("")
        setResults([])

        try {

          const response = await fetch(`http://localhost:3001/youtube/search?q=${encodeURIComponent(query)}`);

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Failed to search YouTube");
          }
          
            setResults(data.videos)

            if (data.videos.length === 0) {
                setError("No videos found for the given query.")
            }

        } catch (err) {
            setError(err.message)
        } finally {
            setIsSearching(false)
        }
    }

  return (
    <div className='upload-video'>
        <h2>Add Videos</h2>
        <div onSubmit={handleSearch} className="video-search-form">

            <label htmlFor="youtube-search">Search YouTube</label>
            <input type="search" id="youtube-search" value={query} onChange={(e) => setQuery(e.target.value)} 
            onKeyDown={(event) => {
                if (event.key === "Enter") {
                    event.preventDefault()
                    handleSearch()
                }
            }} 
            placeholder="Search by song, artist, or video title" />

            {/*need type button to prevent form submission on enter key press*/}
            <button type="button" disabled={isSearching} >
                {isSearching ? "Searching..." : "Search"}
            </button>
        </div>

        {error && <p className="error">{error}</p>}

         <div className="video-search-results">
        {results.map((video) => {
          const isAlreadyAdded = addedVideoIds.includes(
            video.youtubeVideoId
          )

          return (
            <article
              className="video-search-result"
              key={video.youtubeVideoId}
            >
              <img
                src={video.thumbnailUrl}
                alt=""
              />

              <div className="video-search-result-info">
                <h3>{video.title}</h3>
                <p>{video.channelTitle}</p>

                <button
                  type="button"
                  disabled={isAlreadyAdded}
                  onClick={() => onAddVideo(video)}
                >
                  {isAlreadyAdded ? "Added" : "Add video"}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}       