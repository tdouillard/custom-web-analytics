// Applies a SQL file (default supabase/schema.sql) to the shared Supabase database through the Management API.
// Usage: npm run db:apply -- [file.sql] [--dry-run]
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadRepoEnv, ROOT } from "./env.js";
import { maskRef, runQuery } from "./supabase-api.js";

const DEFAULT_SQL = path.join(ROOT, "supabase", "schema.sql");

async function main(argv) {
  loadRepoEnv();
  const dryRun = argv.includes("--dry-run");
  const fileArg = argv.find((arg) => !arg.startsWith("--"));
  const file = fileArg ? path.resolve(fileArg) : DEFAULT_SQL;
  const bytes = statSync(file).size;
  const ref = maskRef(process.env.SUPABASE_PROJECT_REF);

  if (dryRun) {
    console.log(`[dry-run] would apply ${file} (${bytes} bytes) to project ${ref}. Nothing was sent.`);
    return;
  }
  const sql = readFileSync(file, "utf8");
  console.log(`Applying ${file} (${bytes} bytes) to project ${ref}...`);
  await runQuery(sql);
  console.log("Applied.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
