import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

router.get("/public", async (req, res) => {
  if (!process.env.DATABASE_URL) {
    return res
      .status(503)
      .json({ error: "Playlist storage is not configured" });
  }

  try {
    const { rows } = await pool.query(`
      SELECT p.id, p.title, p.description,
        CASE
          WHEN v.youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'
          THEN 'https://i.ytimg.com/vi/' || v.youtube_video_id || '/hqdefault.jpg'
        END AS "imageUrl",
        (
          SELECT COUNT(*)::integer
          FROM public.playlist_likes pl
          WHERE pl.playlist_id = p.id
        ) AS "likesCount",
        (
          SELECT COUNT(*)::integer
          FROM public.playlist_likes pl
          WHERE pl.playlist_id = p.id
            AND pl.created_at >= now() - interval '7 days'
        ) AS "weeklyLikesCount"
      FROM public.playlists p
      LEFT JOIN public.playlist_videos pv ON pv.playlist_id = p.id AND pv.position = 0
      LEFT JOIN public.videos v ON v.id = pv.video_id
      ORDER BY p.created_at DESC, p.id DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error("Failed to load public playlists:", error);
    res.status(500).json({ error: "Could not load public playlists" });
  }
});

// GET /api/playlists/liked -> IDs of the playlists the signed-in user liked
router.get("/liked", requirePlaylistUser, async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  try {
    const { rows } = await pool.query(
      `SELECT playlist_id AS "playlistId"
       FROM public.playlist_likes
       WHERE user_id = $1`,
      [res.locals.userId],
    );
    res.json(rows.map((row) => row.playlistId));
  } catch (error) {
    console.error("Failed to load liked playlists:", error);
    res.status(500).json({ error: "Could not load your likes" });
  }
});

// GET /api/playlists/saved -> full cards for the signed-in user's liked playlists
router.get("/saved", requirePlaylistUser, async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  try {
    const { rows } = await pool.query(
      `
        SELECT
          p.id,
          p.title,
          p.description,
          COALESCE(
            p.image_url,
            CASE
              WHEN v.youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'
              THEN 'https://i.ytimg.com/vi/' || v.youtube_video_id || '/hqdefault.jpg'
            END
          ) AS "imageUrl",
          COALESCE(
            NULLIF(u.raw_user_meta_data->>'username', ''),
            NULLIF(u.raw_user_meta_data->>'full_name', ''),
            'A ChimeIn user'
          ) AS "userName",
          (
            SELECT COUNT(*)::integer
            FROM public.playlist_likes all_likes
            WHERE all_likes.playlist_id = p.id
          ) AS "likesCount",
          true AS liked
        FROM public.playlist_likes saved
        JOIN public.playlists p ON p.id = saved.playlist_id
        LEFT JOIN auth.users u ON u.id = p.user_id
        LEFT JOIN public.playlist_videos pv
          ON pv.playlist_id = p.id AND pv.position = 0
        LEFT JOIN public.videos v ON v.id = pv.video_id
        WHERE saved.user_id = $1
        ORDER BY saved.created_at DESC
      `,
      [res.locals.userId],
    );
    res.json(rows);
  } catch (error) {
    console.error("Failed to load saved playlists:", error);
    res.status(500).json({ error: "Could not load your saved playlists" });
  }
});

router.get("/", requirePlaylistUser, async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  try {
    const result = await pool.query(
      `
      SELECT
        p.id,
        p.user_id AS "userId",
        p.title,
        p.description,
        p.image_url AS "imageUrl",
        p.created_at AS "createdAt",
        p.updated_at AS "updatedAt",

        (
          SELECT COUNT(*)::integer
          FROM public.playlist_likes pl
          WHERE pl.playlist_id = p.id
        ) AS "likesCount",

        COALESCE(
          (
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', v.id,
                'youtubeVideoId', v.youtube_video_id,
                'title', v.title,
                'channelTitle', v.channel_title,
                'thumbnailUrl', v.thumbnail_url,
                'position', pv.position
              )
              ORDER BY pv.position
            )
            FROM public.playlist_videos pv
            JOIN public.videos v
              ON v.id = pv.video_id
            WHERE pv.playlist_id = p.id
          ),
          '[]'::jsonb
        ) AS videos

      FROM public.playlists p
      WHERE p.user_id = $1
      ORDER BY p.created_at DESC
    `,
      [res.locals.userId],
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Failed to retrieve playlists:", error);

    res.status(500).json({
      error: "Failed to retrieve playlists",
    });
  }
});

async function requirePlaylistUser(req, res, next) {
  const authorization = req.get("Authorization");
  if (!authorization || !/^Bearer \S+$/i.test(authorization)) {
    return res.status(401).json({ error: "Sign in to access your playlists" });
  }

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !process.env.DATABASE_URL) {
    return res
      .status(503)
      .json({ error: "Playlist storage is not configured" });
  }

  let user;
  try {
    const response = await fetch(new URL("/auth/v1/user", url), {
      headers: { Authorization: authorization, apikey: key },
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 401 || response.status === 403) {
      return res
        .status(401)
        .json({ error: "Your sign-in expired. Sign in again." });
    }
    if (!response.ok)
      throw new Error("Supabase Auth did not respond successfully");
    user = await response.json();
  } catch {
    return res
      .status(503)
      .json({ error: "Could not verify your sign-in. Try again." });
  }
  if (!user || !user.id || user.is_anonymous) {
    return res.status(401).json({ error: "Sign in to access your playlists" });
  }

  res.locals.userId = user.id;
  next();
}

router.post("/:playlistId/like", requirePlaylistUser, async (req, res) => {
  const playlistId = Number(req.params.playlistId);
  if (!Number.isSafeInteger(playlistId) || playlistId <= 0) {
    return res.status(400).json({ error: "Invalid playlist ID" });
  }

  try {
    // Try to remove an existing like. If nothing was removed, add one.
    const removed = await pool.query(
      `
          DELETE FROM public.playlist_likes
          WHERE playlist_id = $1 AND user_id = $2
        `,
      [playlistId, res.locals.userId],
    );
    const liked = removed.rowCount === 0;

    if (liked) {
      await pool.query(
        `
            INSERT INTO public.playlist_likes (playlist_id, user_id)
            VALUES ($1, $2)
            ON CONFLICT (playlist_id, user_id) DO NOTHING
          `,
        [playlistId, res.locals.userId],
      );
    }

    const { rows } = await pool.query(
      `
        SELECT COUNT(*)::integer AS "likesCount",
          (COUNT(*) FILTER (WHERE created_at >= now() - interval '7 days'))::integer AS "weeklyLikesCount"
        FROM public.playlist_likes
        WHERE playlist_id = $1
      `,
      [playlistId],
    );

    res.json({
      playlistId,
      likesCount: rows[0].likesCount,
      weeklyLikesCount: rows[0].weeklyLikesCount,
      liked,
    });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(404).json({ error: "Playlist not found" });
    }

    console.error("Failed to like playlist:", error);
    res.status(500).json({ error: "Could not like playlist" });
  }
});

router.post("/", requirePlaylistUser, async (req, res) => {
  const { title, description = "", imageUrl, videos } = req.body || {};
  if (
    typeof title !== "string" ||
    !title.trim() ||
    [...title.trim()].length > 100
  ) {
    return res
      .status(400)
      .json({ error: "Enter a playlist title between 1 and 100 characters" });
  }
  if (
    !Array.isArray(videos) ||
    videos.length === 0 ||
    videos.some(
      (video) =>
        !video ||
        typeof video.youtubeVideoId !== "string" ||
        !/^[A-Za-z0-9_-]{11}$/.test(video.youtubeVideoId) ||
        typeof video.title !== "string" ||
        !video.title.trim(),
    )
  ) {
    return res
      .status(400)
      .json({ error: "Add at least one valid YouTube video" });
  }
  if (
    new Set(videos.map((video) => video.youtubeVideoId)).size !== videos.length
  ) {
    return res.status(400).json({ error: "Each video can only be added once" });
  }

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const playlistImage =
      imageUrl ||
      videos[0].thumbnailUrl ||
      `https://img.youtube.com/vi/${videos[0].youtubeVideoId}/0.jpg`;

    const playlistResult = await client.query(
      `
        INSERT INTO public.playlists (
          user_id,
          title,
          description,
          image_url
        )
        VALUES ($1, $2, $3, $4)
        RETURNING
          id,
          user_id AS "userId",
          title,
          description,
          image_url AS "imageUrl",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
      `,
      [
        res.locals.userId,
        title.trim(),
        typeof description === "string" ? description.trim() : "",
        playlistImage,
      ],
    );

    const playlist = playlistResult.rows[0];
    const savedVideos = [];

    for (const [position, video] of videos.entries()) {
      let videoResult = await client.query(
        `
          INSERT INTO public.videos (
            youtube_video_id,
            title,
            channel_title,
            thumbnail_url
          )
          VALUES ($1, $2, $3, $4)

          ON CONFLICT (youtube_video_id) DO NOTHING

          RETURNING
            id,
            youtube_video_id AS "youtubeVideoId",
            title,
            channel_title AS "channelTitle",
            thumbnail_url AS "thumbnailUrl"
        `,
        [
          video.youtubeVideoId.trim(),
          video.title.trim(),
          video.channelTitle || null,
          video.thumbnailUrl || null,
        ],
      );

      // Reuse existing videos without changing metadata used by other playlists.
      if (videoResult.rows.length === 0) {
        videoResult = await client.query(
          `SELECT id, youtube_video_id AS "youtubeVideoId", title,
            channel_title AS "channelTitle", thumbnail_url AS "thumbnailUrl"
            FROM public.videos WHERE youtube_video_id = $1`,
          [video.youtubeVideoId],
        );
      }
      const savedVideo = videoResult.rows[0];

      await client.query(
        `
          INSERT INTO public.playlist_videos (
            playlist_id,
            video_id,
            position
          )
          VALUES ($1, $2, $3)
        `,
        [playlist.id, savedVideo.id, position],
      );

      savedVideos.push({
        ...savedVideo,
        position,
      });
    }

    await client.query("COMMIT");
    transactionStarted = false;

    res.status(201).json({
      ...playlist,
      likesCount: 0,
      videos: savedVideos,
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Failed to create playlist:", error);

    if (error.code === "23503") {
      return res.status(409).json({
        error: "Your account could not be linked to this playlist",
      });
    }

    res.status(500).json({
      error: "Failed to create playlist",
    });
  } finally {
    client?.release();
  }
});

router.get("/:id/comments", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid playlist ID" });
  }

  try {
    const { rows } = await pool.query(`
      SELECT c.id, c.body,
        COALESCE(NULLIF(u.raw_user_meta_data->>'username', ''),
          NULLIF(u.raw_user_meta_data->>'full_name', ''), 'A ChimeIn user') AS "userName"
      FROM public.playlist_comments c
      JOIN auth.users u ON u.id = c.user_id
      WHERE c.playlist_id = $1
      ORDER BY c.id DESC
      LIMIT 50
    `, [id]);
    res.json(rows);
  } catch (error) {
    console.error("Failed to load comments:", error);
    res.status(500).json({ error: "Could not load comments." });
  }
});

router.post("/:id/comments", requirePlaylistUser, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid playlist ID" });
  }

  let body = (req.body || {}).body;
  if (typeof body === "string") body = body.trim();
  if (typeof body !== "string" || !body || body.length > 500) {
    return res.status(400).json({ error: "Enter a comment between 1 and 500 characters." });
  }

  try {
    const { rows } = await pool.query(`
      WITH comment AS (
        INSERT INTO public.playlist_comments (playlist_id, user_id, body)
        VALUES ($1, $2, $3)
        RETURNING id, user_id, body
      )
      SELECT c.id, c.body,
        COALESCE(NULLIF(u.raw_user_meta_data->>'username', ''),
          NULLIF(u.raw_user_meta_data->>'full_name', ''), 'A ChimeIn user') AS "userName"
      FROM comment c
      JOIN auth.users u ON u.id = c.user_id
    `, [id, res.locals.userId, body]);
    res.status(201).json(rows[0]);
  } catch (error) {
    if (error.code === "23503") {
      return res.status(404).json({ error: "Playlist or account no longer exists." });
    }
    console.error("Failed to post comment:", error);
    res.status(500).json({ error: "Could not post comment." });
  }
});

// GET /api/playlists/:id -> one playlist, its creator's name, and its videos
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid playlist id" });
  }

  try {
    // 1. Get the playlist, creator name, like count, and video IDs in order.
    const { rows } = await pool.query(`
      SELECT p.id, p.title, p.description,
        COALESCE(
          NULLIF(u.raw_user_meta_data->>'username', ''),
          NULLIF(u.raw_user_meta_data->>'full_name', ''),
          'A ChimeIn user'
        ) AS "userName",
        (
          SELECT COUNT(*)::integer
          FROM public.playlist_likes pl
          WHERE pl.playlist_id = p.id
        ) AS "likesCount",
        ARRAY(
          SELECT v.youtube_video_id
          FROM public.playlist_videos pv
          JOIN public.videos v ON v.id = pv.video_id
          WHERE pv.playlist_id = p.id
          ORDER BY pv.position
        ) AS "videoIds"
      FROM public.playlists p
      LEFT JOIN auth.users u ON u.id = p.user_id
      WHERE p.id = $1
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }
    const { videoIds, ...playlist } = rows[0];

    // 2. Ask YouTube for all the videos' details in ONE request (max 50 IDs).
    let videos = [];
    if (videoIds.length > 0) {
      const params = new URLSearchParams({
        part: "snippet",
        id: videoIds.slice(0, 50).join(","),
      });
      const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params}`, {
        headers: { "X-Goog-Api-Key": process.env.YOUTUBE_API_KEY || "" },
        signal: AbortSignal.timeout(10_000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "YouTube request failed");

      videos = data.items.map((item) => ({
        youtubeVideoId: item.id,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        thumbnailUrl: item.snippet.thumbnails?.medium?.url ?? null,
      }));
    }

    res.json({ ...playlist, videos });
  } catch (error) {
    console.error("Failed to load playlist:", error);
    res.status(500).json({ error: "Could not load this playlist" });
  }
});

export default router;
