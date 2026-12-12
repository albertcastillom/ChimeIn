# Chime In

Chime In is a YouTube playlist-sharing site built with React + Vite, Express 5 (`server/`), Supabase (auth + Postgres), and the YouTube Data API.

**Live site:** https://chimein-q2je.onrender.com (no setup needed; skip to step 5). The first load may take a minute while Render wakes up.

## 1. Prerequisites

- Node.js 20+ (with npm) and Git
- A Supabase project (free tier) and a YouTube Data API v3 key (Google Cloud Console)

## 2. Install dependencies

```bash
git clone https://github.com/albertcastillom/ChimeIn.git
cd ChimeIn
npm install            # frontend
cd server
npm install            # API (server)
cd ..
```

## 3. Set up the database and environment

1. In Supabase, open **SQL Editor** and run `server/db/schema.sql`, `server/db/unique_usernames.sql`, and `server/db/playlist_comments.sql` in that order. For an existing database, run each missing script once.
2. In Supabase **Authentication**, set Site URL to `http://localhost:5173` and enable the **Google** provider.
3. Create `.env.local` in the project root (copy `.env.local.example`):

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

4. Create `server/.env`:

```
PORT=3001
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
DATABASE_URL=postgresql://...   # Supabase "Session pooler" connection string
YOUTUBE_API_KEY=...
```

## 4. Run the app

```bash
# Terminal 1: API on http://localhost:3001
cd server
npm run dev

# Terminal 2: frontend on http://localhost:5173
npm run dev
```

Open **http://localhost:5173**. Vite forwards `/api` requests to port 3001.

**Deploying on Render:** `render.yaml` builds the frontend and serves it from Express. In the Render dashboard, add every variable above (the `VITE_` ones are needed at build time). In Supabase, add the Render URL to Site URL and Redirect URLs so Google sign-in and reset links return there.

## 5. Feature walkthrough

**A. Sign up / sign in**

1. Click **My Account**, then **Sign up**. Enter a username, email, and password (6+ characters).
2. Confirm the email if Supabase asks, then **Sign in**. You should see "Signed in as <email>".
3. **Sign out**, then try **Continue with Google**.

**B. Password reset**

1. Sign out. On **My Account**, type your email and click **Forgot password?**
2. Open the emailed link. It returns to **My Account** with a **Set a new password** form.
3. Enter a new password twice and click **Save password**. Sign in with the new password.

**C. Create a playlist (YouTube search)**

1. While signed in, click **Upload**.
2. Enter a title and description.
3. Under **Search YouTube**, search for a song and click **Add video** on a few results. Use **Remove** to drop one.
4. Click **Upload playlist**. You land on **Playlists**, which lists your playlists.

**D. Playlist detail page**

1. On **Home** (all public playlists) or **Playlists**, click a playlist's image or title.
2. The detail page shows the creator, a YouTube player, and the video list. Click a video to play it.

**E. Like a playlist**

1. On **Home**, click the ♡ on a card. It becomes ♥ and the count goes up.
2. Click again to unlike. Refresh; it persists.
3. Signed out, clicking ♡ shows "Sign in to like playlists."

## Troubleshooting

- **"Sign-in is currently unavailable"**: root `.env.local` is missing or wrong. Fix it and restart Vite.
- **Database connection errors**: check `DATABASE_URL` uses the Session pooler (port 5432).
