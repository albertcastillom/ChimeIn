import { useEffect, useState } from "react";
import EmailAuthForm from "../components/EmailAuthForm.jsx";
import PlaylistGrid from "../components/PlaylistGrid.jsx";
import { supabase } from "../supabase.js";
import "./Account.css";
import "./PlaylistPages.css";

export default function Account() {
  const [session, setSession] = useState();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [authMode, setAuthMode] = useState("sign-in");
  const [isRecovering, setIsRecovering] = useState(false);
  const [savedPage, setSavedPage] = useState({ status: "idle", playlists: [] });
  const [updatingPlaylistId, setUpdatingPlaylistId] = useState(null);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((event, currentSession) => {
      setSavedPage({ status: "idle", playlists: [] });
      setSession(currentSession);
      if (event === "PASSWORD_RECOVERY") { setIsRecovering(true); }   
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;

    const request = new AbortController();

    async function loadSavedPlaylists() {
      try {
        const response = await fetch("/api/playlists/saved", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          signal: request.signal,
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Could not load your saved playlists.");
        }
        if (!request.signal.aborted) {
          setSavedPage({ status: "ready", playlists: data });
        }
      } catch (savedError) {
        if (!request.signal.aborted) {
          setSavedPage({
            status: "error",
            playlists: [],
            message: savedError.message,
          });
        }
      }
    }

    loadSavedPlaylists();
    return () => request.abort();
  }, [session]);

  async function signInWithGoogle() {
    setIsSigningIn(true);
    setError("");
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: new URL("/account", window.location.origin).href },
    });
    if (error) {
      setError(error.message);
      setIsSigningIn(false);
    }
  }
  async function signUpNewUser({ username, email, password }) {
    setIsSigningIn(true);
    setError("");
    setMessage("");

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username },
          emailRedirectTo: new URL("/account", window.location.origin).href,
        },
      });
      if (signUpError) throw signUpError;

      if (!data.session) {
        setMessage("Check your email to confirm your account, then sign in.");
        setAuthMode("sign-in");
      }
    } catch (signUpError) {
      setError(await usernameErrorMessage(signUpError, username));
    } finally {
      setIsSigningIn(false);
    }
  }

  async function signInWithEmail({ email, password }) {
    setIsSigningIn(true);
    setError("");
    setMessage("");

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;
    } catch (signInError) {
      setError(signInError.message);
    } finally {
      setIsSigningIn(false);
    }
  }

  async function sendResetEmail(email) {
    setError("");
    setMessage("");
    if (!email) return setError("Enter your email first.");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: new URL("/account", window.location.origin).href,
    });
    if (resetError) setError(resetError.message);
    else setMessage("Check your email for a password reset link.");
  }

    async function updatePassword(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const password = formData.get("new-password");
    if (password !== formData.get("confirm-new-password")) {
      return setError("Passwords do not match.");
    }
    setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) return setError(updateError.message);
    setIsRecovering(false);
    setMessage("Password updated!");
  }

  function handleEmailAuth(credentials) {
    if (authMode === "sign-up") return signUpNewUser(credentials);
    return signInWithEmail(credentials);
  }

  async function signOut() {
    setError("");
    setMessage("");
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) setError(error.message);
  }

  async function usernameErrorMessage(error, username) {
    if (error.code !== "unexpected_failure") return error.message;

    const { data } = await supabase.rpc("username_taken", {
      name_to_check: username,
    });

    if (data) return "That username is already taken.";
    return error.message;
  }

  async function updateUsername(event) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("username");
    const username = input.value.trim();
    setError("");
    setMessage("");
    if (!username) return setError("Enter a username.");

    setIsSavingUsername(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { username },
      });
      if (updateError) throw updateError;
      input.value = username;
      setMessage("Username updated!");
    } catch (updateError) {
      setError(await usernameErrorMessage(updateError, username));
    } finally {
      setIsSavingUsername(false);
    }
  }

  async function removeSavedPlaylist(playlistId) {
    if (!session || savedPage.status !== "ready") return;

    const removedPlaylist = savedPage.playlists.find(
      (playlist) => playlist.id === playlistId,
    );
    if (!removedPlaylist) return;

    setError("");
    setUpdatingPlaylistId(playlistId);
    setSavedPage((current) => ({
      ...current,
      playlists: current.playlists.filter((playlist) => playlist.id !== playlistId),
    }));

    try {
      const response = await fetch(`/api/playlists/${playlistId}/like`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not remove the saved playlist.");
      }

      if (result.liked) {
        setSavedPage((current) => ({
          ...current,
          playlists: [
            { ...removedPlaylist, liked: true, likesCount: result.likesCount },
            ...current.playlists,
          ],
        }));
      }
    } catch (removeError) {
      setSavedPage((current) => ({
        ...current,
        playlists: [removedPlaylist, ...current.playlists],
      }));
      setError(removeError.message);
    } finally {
      setUpdatingPlaylistId(null);
    }
  }

  const userMetadata = (session && session.user.user_metadata) || {};

  return (
    <div className="playlist-page account-container">
      <h1>My Account</h1>
      {!supabase && <p>Sign-in is currently unavailable.</p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      {isRecovering && (
        <form onSubmit={updatePassword}>
          <fieldset className="account-fields">
            <legend>Set a new password</legend>
            <label>
              New password
              <input type="password" name="new-password" autoComplete="new-password" minLength={6} required />
            </label>
            <label>
              Confirm new password
              <input type="password" name="confirm-new-password" autoComplete="new-password" minLength={6} required />
            </label>
            <button className="header-btn" type="submit">Save password</button>
          </fieldset>
        </form>
      )}

      {session && <p>Signed in as {session.user.email}</p>}
      {session && <button className="header-btn" type="button" onClick={signOut}>Sign out</button>}
      {session && (
        <form key={session.user.id} onSubmit={updateUsername}>
          <fieldset className="account-fields" disabled={isSavingUsername}>
            <legend>Edit username</legend>
            <label>
              Username
              <input
                type="text"
                name="username"
                autoComplete="username"
                defaultValue={userMetadata.username || userMetadata.full_name || ""}
                required
              />
            </label>
            <button className="header-btn" type="submit">Save username</button>
          </fieldset>
        </form>
      )}
      {!session && (
        <button
          className="header-btn"
          type="button"
          onClick={signInWithGoogle}
          disabled={!supabase || session === undefined || isSigningIn}
        >
          Continue with Google
        </button>
      )}

      {!session && supabase && session !== undefined && (
        <EmailAuthForm
          mode={authMode}
          isSubmitting={isSigningIn}
          onSubmit={handleEmailAuth}
          onModeChange={(mode) => {
            setAuthMode(mode);
            setError("");
            setMessage("");
          }}
          onForgotPassword={sendResetEmail}
        />
      )}

      {session && (
        <section className="saved-playlists" aria-labelledby="saved-playlists-title">
          <h2 id="saved-playlists-title">Saved Playlists</h2>
          {savedPage.status === "idle" && (
            <p role="status">Loading your saved playlists...</p>
          )}
          {savedPage.status === "error" && (
            <p role="alert">{savedPage.message}</p>
          )}
          {savedPage.status === "ready" && savedPage.playlists.length === 0 && (
            <p>You haven’t saved any playlists yet.</p>
          )}
          {savedPage.status === "ready" && savedPage.playlists.length > 0 && (
            <PlaylistGrid
              playlists={savedPage.playlists}
              onLike={removeSavedPlaylist}
              likingPlaylistId={updatingPlaylistId}
            />
          )}
        </section>
      )}

    </div>
  );
}
