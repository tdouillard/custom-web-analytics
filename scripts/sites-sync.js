// Registers the tracked sites in stats.sites (id, name, allowed origins): the platform apps from infra/apps.json and
// the Hub's projects that have a website, from hub/apps.json.
// Usage: npm run sites:sync -- [--dry-run] [--apps <infra apps.json>] [--hub-apps <hub apps.json>]
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadRepoEnv, ROOT } from "./env.js";
import { runQuery } from "./supabase-api.js";

const DEFAULT_APPS = path.resolve(ROOT, "..", "infra", "apps.json");
const DEFAULT_HUB_APPS = path.resolve(ROOT, "..", "hub", "apps.json");
/* Registry ids that never get a site: the platform admin has no pages of its own. */
const NON_TRACKED_IDS = ["platform"];
/* The Hub has no OAuth client nor Hub entry of its own, but it is a website people visit. */
const HUB_ID = "hub";
/* This app's own id: the dashboard is not tracked. */
const SELF_ID = "stats";
const SCHEME = "https://";

/* One site per registry app that has an OAuth client or a Hub entry, with its production origin. */
export function sitesFromRegistry(registry) {
  if (!Array.isArray(registry.apps)) throw new Error("apps.json has no apps array");
  return registry.apps
    .filter(
      (app) => !NON_TRACKED_IDS.includes(app.id) && app.id !== SELF_ID && (app.oauth || app.hub || app.id === HUB_ID),
    )
    .map((app) => ({
      id: app.id,
      name: app.name ?? app.id,
      origins: [`${SCHEME}${app.domain ?? `${app.id}.${registry.baseDomain}`}`],
    }));
}

/* One site per Hub project with a live URL. Projects on GitHub Pages share the origin https://<owner>.github.io. */
export function sitesFromHubRegistry(hubRegistry) {
  if (!Array.isArray(hubRegistry.projects)) return [];
  return hubRegistry.projects
    .filter((project) => typeof project.url === "string" && project.url.startsWith(SCHEME))
    .map((project) => ({
      id: project.id,
      name: (typeof project.name === "object" ? project.name.en : project.name) ?? project.id,
      origins: [new URL(project.url).origin],
    }));
}

/* Single-quoted SQL literal: the only escaping a standard-conforming string needs is doubling the quote. */
export function sqlString(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

/* Upsert: new sites are inserted; existing ones get the registry name and their origins merged (never removed). */
export function sitesSql(sites) {
  if (sites.length === 0) return "";
  const rows = sites.map(
    (site) =>
      `(${sqlString(site.id)}, ${sqlString(site.name)}, array[${site.origins.map(sqlString).join(", ")}]::text[])`,
  );
  return [
    "insert into stats.sites (id, name, origins) values",
    `${rows.join(",\n")}`,
    "on conflict (id) do update set name = excluded.name,",
    "  origins = (select array(select distinct unnest(stats.sites.origins || excluded.origins)));",
  ].join("\n");
}

function flagValue(argv, name) {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
}

async function main(argv) {
  loadRepoEnv();
  const dryRun = argv.includes("--dry-run");
  const appsPath = flagValue(argv, "--apps") ?? DEFAULT_APPS;
  const hubAppsPath = flagValue(argv, "--hub-apps") ?? DEFAULT_HUB_APPS;
  const sites = [
    ...sitesFromRegistry(JSON.parse(readFileSync(appsPath, "utf8"))),
    ...sitesFromHubRegistry(JSON.parse(readFileSync(hubAppsPath, "utf8"))),
  ];
  const sql = sitesSql(sites);

  if (sites.length === 0) {
    console.log(`No app in ${appsPath} needs a site.`);
    return;
  }
  if (dryRun) {
    console.log(`[dry-run] ${sites.length} sites from ${appsPath}. Nothing was sent. SQL:\n`);
    console.log(sql);
    return;
  }
  await runQuery(sql);
  console.log(`Synced ${sites.length} sites: ${sites.map((site) => site.id).join(", ")}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
