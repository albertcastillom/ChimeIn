import "./Account.css";
import "./PlaylistPages.css";

export default function Account() {
  return (
    <div className="playlist-page account-container">
      <h1>My Account</h1>
      <p>Sign-in</p>

      <button className="header-btn" type="button" disabled>
        Continue with Google
      </button>

      <form>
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
