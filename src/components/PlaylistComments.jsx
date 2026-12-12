import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabase.js";
import "./UploadPlaylist.css";

export default function PlaylistComments({ playlistId, canComment }) {
  const [comments, setComments] = useState(null);
  const [error, setError] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const url = `/api/playlists/${playlistId}/comments`;

  useEffect(() => {
    const request = new AbortController();

    async function loadComments() {
      try {
        const response = await fetch(url, { signal: request.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load comments.");
        if (!request.signal.aborted) setComments(data);
      } catch (loadError) {
        if (!request.signal.aborted) setError(loadError.message);
      }
    }

    loadComments();
    return () => request.abort();
  }, [url]);

  async function postComment(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form).get("body").trim();
    setError("");
    if (!body) return setError("Enter a comment.");

    setIsPosting(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Sign in to post a comment.");

      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ body }),
      });
      const comment = await response.json();
      if (!response.ok) throw new Error(comment.error || "Could not post comment.");

      setComments((current) => [comment, ...current].slice(0, 50));
      form.reset();
    } catch (postError) {
      setError(postError.message);
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <section className="playlist-comments" aria-labelledby="comments-title">
      <h2 id="comments-title">Comments</h2>
      {error && <p role="alert">{error}</p>}
      {!comments && !error && <p role="status">Loading comments...</p>}
      {!canComment && <p><Link to="/account">Sign in</Link> to post a comment.</p>}
      {canComment && comments && (
        <form className="upload-form" onSubmit={postComment}>
          <label htmlFor="comment-body">Write a comment</label>
          <textarea id="comment-body" name="body" rows={3} maxLength={500} required disabled={isPosting} />
          <button className="header-btn" type="submit" disabled={isPosting}>Post comment</button>
        </form>
      )}
      {comments && comments.length === 0 && <p>No comments yet.</p>}
      {comments && comments.length > 0 && (
        <ul aria-live="polite">
          {comments.map((comment) => (
            <li key={comment.id}>
              <strong>{comment.userName}</strong>
              <p>{comment.body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
