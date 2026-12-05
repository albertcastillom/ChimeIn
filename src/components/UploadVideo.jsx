import { useState } from 'react';

import './UploadVideo.css'

const YOUTUBE_SEARCH_URL ="https://www.googleapis.com/youtube/v3/search"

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

        const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY

        setIsSearching(true)
        setError("")
        setResults([])

        const searchParams = new URLSearchParams({
            part: "snippet",
            type: "video",
            videoEmbeddable: "true",
            maxResults: "8",
            q: trimmedQuery,
        })

        //fetch videos from YouTube API
        try {
            const response = await fetch(
                `${YOUTUBE_SEARCH_URL}?${searchParams}`,
                {
                    headers: {
                        "X-Goog-Api-Key": apiKey,
                    },
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error.message || "Failed to fetch videos.")
            }

            //map the API response to a simplified video object
            const videoResults = data.items.map((item) => ({
                youtubeVideoId: item.id.videoId,
                title: item.snippet.title,
                channelTitle: item.snippet.channelTitle,
                thumbnailUrl: item.snippet.thumbnails.default.url,
            }))

            setResults(videoResults)

            if (videoResults.length === 0) {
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
            <button type="button" disabled={isSearching} onClick={handleSearch}>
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