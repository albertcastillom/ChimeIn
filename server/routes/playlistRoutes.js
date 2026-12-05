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

export default router;
