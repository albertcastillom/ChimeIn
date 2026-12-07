import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let supabase;
if (url && key && key.startsWith("sb_publishable_")) {
  supabase = createClient(url, key, { auth: { flowType: "pkce" } });
}

export { supabase };
