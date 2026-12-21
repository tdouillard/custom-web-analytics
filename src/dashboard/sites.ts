/* Validation of a site typed in the admin form, and the snippet to paste in the tracked pages. Pure: no DOM, no network. */
import { SITE_ID_MAX, SITE_NAME_MAX, TRACKER_URL } from "../config";
import type { Site } from "./api";

export const SITE_ID_PATTERN = new RegExp(`^[a-z0-9][a-z0-9_-]{0,${SITE_ID_MAX - 1}}$`);

export function siteIdValid(id: string): boolean {
  return SITE_ID_PATTERN.test(id);
}

/* One origin in the form: `https://host[:port]`, with no path, query, fragment or credentials. */
export function originValid(raw: string): boolean {
  try {
    const url = new URL(raw);
    const bare = raw.endsWith("/") ? raw.slice(0, -1) : raw;
    return url.protocol === "https:" && url.origin === bare && !url.username && !url.password;
  } catch {
    return false;
  }
}

/* Splits the comma- or space-separated field. Valid origins are returned once each, invalid ones are kept to show back. */
export function parseOrigins(input: string): { origins: string[]; invalid: string[] } {
  const parts = input
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter((part) => part !== "");
  const origins: string[] = [];
  const invalid: string[] = [];
  for (const part of parts) {
    if (!originValid(part)) {
      invalid.push(part);
      continue;
    }
    const normalised = part.endsWith("/") ? part.slice(0, -1) : part;
    if (!origins.includes(normalised)) origins.push(normalised);
  }
  return { origins, invalid };
}

export interface SiteInput {
  id: string;
  name: string;
  origins: string;
}

export type SiteProblem = { field: "id" } | { field: "name" } | { field: "origins"; invalid: string[] };

export interface SiteCheck {
  site: Site | null;
  problems: SiteProblem[];
}

/* Checks the form. `site` is set only when there are no problems; origins are normalised (trailing slash removed). */
export function checkSite(input: SiteInput): SiteCheck {
  const problems: SiteProblem[] = [];
  const id = input.id.trim();
  const name = input.name.trim();
  if (!siteIdValid(id)) problems.push({ field: "id" });
  if (name.length === 0 || name.length > SITE_NAME_MAX) problems.push({ field: "name" });
  const { origins, invalid } = parseOrigins(input.origins);
  if (invalid.length > 0 || origins.length === 0) problems.push({ field: "origins", invalid });
  if (problems.length > 0) return { site: null, problems };
  return { site: { id, name, origins }, problems };
}

/* The snippet for the host pages: the tracker loaded with the site's id. */
export function snippetFor(id: string): string {
  return `<script src="${TRACKER_URL}" data-site="${id}" defer></script>`;
}
