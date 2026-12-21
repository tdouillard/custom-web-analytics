// Deploys the Edge Function `hit` (supabase/functions/hit) with the Supabase CLI, through the Management API.
// Usage: npm run fn:deploy -- [--dry-run] [--yes]
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { loadRepoEnv, requireEnv } from "./env.js";
import { maskRef } from "./supabase-api.js";

const FUNCTION_NAME = "hit";
const CLI = ["npx", "--yes", "supabase@latest"];

/* The arguments after `supabase@latest`. Dry-run passes a masked ref here, the real run the full one. */
export function deployArgs(ref) {
  return ["functions", "deploy", FUNCTION_NAME, "--project-ref", ref, "--no-verify-jwt", "--use-api"];
}

async function main(argv) {
  loadRepoEnv();
  const dryRun = argv.includes("--dry-run");
  const ref = process.env.SUPABASE_PROJECT_REF;
  const shown = [...CLI, ...deployArgs(maskRef(ref))].join(" ");

  if (dryRun) {
    console.log(`[dry-run] would run: ${shown}`);
    return;
  }
  requireEnv(["SUPABASE_PROJECT_REF", "SUPABASE_ACCESS_TOKEN"]);
  console.log(`Deploying function ${FUNCTION_NAME} to project ${maskRef(ref)}...`);
  // Pass --yes through: the Supabase CLI asks for confirmation before changing a hosted project.
  const passthrough = argv.filter((arg) => arg === "--yes");
  const args = [...CLI.slice(1), ...deployArgs(ref), ...passthrough];
  // On Windows npx is a .cmd shim, so it needs a shell. The token travels in the environment, never in the command line.
  const result =
    process.platform === "win32"
      ? spawnSync([CLI[0], ...args].join(" "), { stdio: "inherit", shell: true, env: process.env })
      : spawnSync(CLI[0], args, { stdio: "inherit", env: process.env });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
