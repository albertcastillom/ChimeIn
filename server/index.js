import express from "express";
import cors from "cors";
import { pool } from "./db.js";

const app = express();
app.use(cors());          // lets the Vite app (port 5173) call this server
app.use(express.json());  // reads JSON request bodies (for POST /songs later)

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT now()");
    res.json({ connected: true, time: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ connected: false, error: err.message });
  }
});

app.get("/playlists", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, COUNT(pv.video_id)::int AS video_count
      FROM playlist p
      LEFT JOIN playlist_video pv ON pv.playlist_id = p.id
      GROUP BY p.id
      ORDER BY p.date_created DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}); 

app.post("/playlists", async (req, res) => {
  const { name, author_name, description } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: "Playlist name is required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO playlist (name, author_name, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name.trim(), author_name || null, description || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));