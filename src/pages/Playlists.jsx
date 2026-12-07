import PlaylistGrid from "../components/PlaylistGrid"
import {useEffect, useState} from "react"
import { Link } from "react-router-dom"
import { supabase } from "../supabase.js"
import "./PlaylistPages.css"

export default function Playlists() {
  const [page, setPage] = useState({ status: "loading" })

  useEffect(() => {
    if (!supabase) return

    let request

    async function loadPlaylists(token, signal) {
      try {
        const response = await fetch("/api/playlists", {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || "Could not load your playlists.")
        if (!signal.aborted) setPage({ status: "ready", playlists: data })
      } catch (error) {
        if (!signal.aborted) setPage({ status: "error", message: error.message })
      }
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Stop an old request when the active account changes.
      if (request) request.abort()
      if (!session) {
        setPage({ status: "signed-out" })
        return
      }

      request = new AbortController()
      setPage({ status: "loading" })
      loadPlaylists(session.access_token, request.signal)
    })

    return () => {
      data.subscription.unsubscribe()
      if (request) request.abort()
    }
  }, [])

  return (
    <div className="playlist-page">
      <h1>Your playlists</h1>
      <p>Collect the tracks you love and keep your ideas together.</p>
      <Link to="/upload" className="header-btn new-playlist-link">New Playlist</Link>

      {!supabase && <p>Sign-in is currently unavailable.</p>}
      {supabase && page.status === "loading" && <p role="status">Loading your playlists...</p>}
      {page.status === "signed-out" && <p>Sign in on <Link to="/account">My Account</Link> to see your playlists.</p>}
      {page.status === "error" && <p role="alert">{page.message}</p>}
      {page.status === "ready" && <PlaylistGrid playlists={page.playlists} />}

    </div>
  )
}
