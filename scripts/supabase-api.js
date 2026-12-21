// Shared by the scripts that talk to the Supabase Management API (db:apply, sites:sync).
import { requireEnv } from "./env.js";

const API = "https://api.supabase.com/v1/projects";
const MASK_KEEP = 4;
const ERROR_BODY_MAX = 500;

/* Shows only the first characters of the project ref, so logs never carry the full ref. */
export function maskRef(ref) {
  if (!ref) return "<not set>";
  return `${ref.slice(0, MASK_KEEP)}****`;
}

/* Runs one SQL text on the project's database. Throws with the HTTP status and a short body on failure. */
export async function runQuery(sql) {
  requireEnv(["SUPABASE_PROJECT_REF", "SUPABASE_ACCESS_TOKEN"]);
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  const url = `${API}/${encodeURIComponent(process.env.SUPABASE_PROJECT_REF)}/database/query`;
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  const body = await response.text();
  if (!response.ok) {
    // Never echo the token, even if the API quotes the request back.
    const safe = body.split(token).join("***").slice(0, ERROR_BODY_MAX);
    throw new Error(`Supabase Management API answered HTTP ${response.status}: ${safe}`);
  }
  return body;
}
