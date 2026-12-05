import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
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
      ORDER BY p.created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Failed to retrieve playlists:", error);

    res.status(500).json({
      error: "Failed to retrieve playlists",
    });
  }
});

router.post("/", async (req, res) => {
  const { userId, title, description = "", imageUrl, videos } = req.body;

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
        userId.trim(),
        title.trim(),
        typeof description === "string" ? description.trim() : "",
        playlistImage,
      ],
    );

    const playlist = playlistResult.rows[0];
    const savedVideos = [];

    for (const [position, video] of videos.entries()) {
      const videoResult = await client.query(
        `
          INSERT INTO public.videos (
            youtube_video_id,
            title,
            channel_title,
            thumbnail_url
          )
          VALUES ($1, $2, $3, $4)

          ON CONFLICT (youtube_video_id)
          DO UPDATE SET
            title = EXCLUDED.title,
            channel_title = EXCLUDED.channel_title,
            thumbnail_url = EXCLUDED.thumbnail_url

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
      return res.status(400).json({
        error: "The supplied userId does not belong to an existing user",
      });
    }

    res.status(500).json({
      error: "Failed to create playlist",
    });
  } finally {
    client?.release();
  }
});

export default router;
