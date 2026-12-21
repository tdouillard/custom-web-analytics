// Tiny .env loader for the repo scripts. No dependency. Never overrides a variable that is already set in process.env.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;
const QUOTES = ['"', "'"];

/* Parses KEY=VALUE lines. Blank lines and lines starting with # are ignored; one pair of matching quotes is stripped. */
export function parseEnv(text) {
  const values = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    if (!KEY.test(key)) continue;
    let value = line.slice(eq + 1).trim();
    if (value.length >= 2 && QUOTES.includes(value[0]) && value.endsWith(value[0])) value = value.slice(1, -1);
    values[key] = value;
  }
  return values;
}

/* Loads one file into process.env (only for names not set yet). A missing file is not an error. */
export function loadEnvFile(file) {
  if (!existsSync(file)) return {};
  const values = parseEnv(readFileSync(file, "utf8"));
  for (const [key, value] of Object.entries(values)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }
  return values;
}

/* Deploy secrets first, then the public values. The first file that sets a name wins. */
export function loadRepoEnv(root = ROOT) {
  loadEnvFile(path.join(root, ".env.deploy"));
  loadEnvFile(path.join(root, ".env.local"));
}

/* Throws listing every name that is missing or empty. */
export function requireEnv(names) {
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")} (set them in .env.deploy or .env.local)`);
  }
}
