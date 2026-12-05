import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

router.get("/health", (req, res) => {
  res.json({ ok: true });
});

router.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT now()");

    res.json({
      connected: true,
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database connection test failed:", error);

    res.status(500).json({
      connected: false,
      error: "Database connection failed",
    });
  }
});

export default router;
