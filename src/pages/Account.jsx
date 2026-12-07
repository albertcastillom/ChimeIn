import { useEffect, useState } from "react";
import { supabase } from "../supabase.js";
import "./Account.css";
import "./PlaylistPages.css";

export default function Account() {
  const [session, setSession] = useState();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((event, currentSession) => {
      setSession(currentSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function signInWithGoogle() {
    setIsSigningIn(true);
    setError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: new URL("/account", window.location.origin).href },
    });
    if (error) {
      setError(error.message);
      setIsSigningIn(false);
    }
  }

  async function signOut() {
    setError("");
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) setError(error.message);
  }

  return (
    <div className="playlist-page account-container">
      <h1>My Account</h1>
      {!supabase && <p>Google sign-in is currently unavailable.</p>}
      {error && <p role="alert">{error}</p>}
      {session && <p>Signed in as {session.user.email}</p>}
      {session && <button className="header-btn" type="button" onClick={signOut}>Sign out</button>}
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

      <form hidden={Boolean(session)}>
        <fieldset className="account-fields" disabled>
          <legend>Sign in with a password</legend>

          <label>
            Email or username
            <input
              type="text"
              name="username"
              autoComplete="username"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>

          <button className="header-btn" type="submit">
            Sign in
          </button>
        </fieldset>
      </form>
    </div>
  );
}
