import pg from "pg";
import "dotenv/config";   // loads .env into process.env


export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,                    // stay well under Supabase's connection limit
  idleTimeoutMillis: 10000,  // close our idle connections before Supabase does
});

pool.on("error", (err) => console.error("DB pool error:", err.message));