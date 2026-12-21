// Deno entry point of the `hit` Edge Function. Excluded from lint and typecheck: it uses Deno globals, and the logic
// lives in lib.ts, which is tested.
import { handleHit, type Rpc } from "./lib.ts";

const url = Deno.env.get("SUPABASE_URL")!;
// Service role: only this function may call the write path (stats.record_hit, stats.daily_salt).
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const rpc: Rpc = async (fn, args) => {
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      // Route the call to the stats schema, not the default public one.
      "Content-Profile": "stats",
      "Accept-Profile": "stats",
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`rpc ${fn} failed with status ${res.status}`);
  return res.json();
};

Deno.serve((req) => handleHit(req, rpc));
