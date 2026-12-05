import { Router } from "express";
const router = Router();

const YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";

router.get("/search", async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (!query) {
    return res.status(400).json({
      error: "A search query is required",
    });
  }

  if (query.length > 100) {
    return res.status(400).json({
      error: "Search query must be 100 characters or fewer",
    });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    console.error("YOUTUBE_API_KEY is not configured");

    return res.status(500).json({
      error: "YouTube search is not configured",
    });
  }

  const searchParams = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoEmbeddable: "true",
    maxResults: "8",
    q: query,
  });

  try {
    const response = await fetch(`${YOUTUBE_SEARCH_URL}?${searchParams}`, {
      headers: {
        "X-Goog-Api-Key": apiKey,
      },
      signal: AbortSignal.timeout(10_000),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("YouTube API error:", {
        status: response.status,
        message: data.error?.message,
      });

      return res.status(502).json({
        error: "YouTube search failed",
      });
    }

    const videos = data.items
      .filter((item) => item.id?.videoId)
      .map((item) => ({
        youtubeVideoId: item.id.videoId,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        thumbnailUrl:
          item.snippet.thumbnails?.medium?.url ??
          item.snippet.thumbnails?.default?.url ??
          null,
      }));

    res.json({ videos });
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return res.status(504).json({
        error: "YouTube search timed out",
      });
    }

    console.error("YouTube search request failed:", error);

    res.status(500).json({
      error: "Unable to search YouTube",
    });
  }
});

export default router;
