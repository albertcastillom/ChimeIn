import { useEffect, useState } from "react";
import EmailAuthForm from "../components/EmailAuthForm.jsx";
import { supabase } from "../supabase.js";
import "./Account.css";
import "./PlaylistPages.css";

export default function Account() {
  const [session, setSession] = useState();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [authMode, setAuthMode] = useState("sign-in");

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((event, currentSession) => {
      setSession(currentSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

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
      setError(signUpError.message);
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

  return (
    <div className="playlist-page account-container">
      <h1>My Account</h1>
      {!supabase && <p>Sign-in is currently unavailable.</p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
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
        />
      )}

    </div>
  );
}
