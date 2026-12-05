import express from "express";
import cors from "cors";

import systemRoutes from "./routes/systemRoutes.js";
import playlistRoutes from "./routes/playlistRoutes.js";
import youtubeRoutes from "./routes/youtubeRoutes.js";

const app = express();
app.use(cors()); // lets the Vite app (port 5173) call this server
app.use(express.json()); // reads JSON request bodies (for POST /songs later)

app.use("/", systemRoutes);
app.use("/playlists", playlistRoutes);
app.use("/youtube", youtubeRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
