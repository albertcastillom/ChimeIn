import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";

import systemRoutes from "./routes/systemRoutes.js";
import playlistRoutes from "./routes/playlistRoutes.js";
import youtubeRoutes from "./routes/youtubeRoutes.js";

const app = express();
app.use(express.json()); // reads JSON request bodies (for POST /songs later)

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/youtube", youtubeRoutes);
app.use("/api/playlists", playlistRoutes);
app.get(["/", "/upload", "/playlists", "/playlists/:id", "/account"], (req, res) => res.sendFile(index));

if (process.env.NODE_ENV !== "production") {
  // Keep the database diagnostics and legacy routes local.
  app.use(cors());
  app.use("/", systemRoutes);
  app.use("/playlists", playlistRoutes);
  app.use("/youtube", youtubeRoutes);
}

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const index = fileURLToPath(new URL("../dist/index.html", import.meta.url));
app.use(express.static(dist));
app.get(["/", "/upload", "/playlists", "/account"], (req, res) => res.sendFile(index));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
