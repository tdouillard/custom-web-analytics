/* Tuning of the dashboard: periods, chart sizes, limits and storage keys. Nothing here is a magic number in the code. */

export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;
/* Timestamps from the hits carry whole seconds; the wall clock of a time zone is read at this precision. */
export const SECOND_MS = 1_000;

/* Selectable periods: `count` hours for the hour bucket, `count` days for the day bucket. */
export const RANGES = [
  { id: "24h", bucket: "hour", count: 24 },
  { id: "7d", bucket: "day", count: 7 },
  { id: "30d", bucket: "day", count: 30 },
  { id: "90d", bucket: "day", count: 90 },
] as const;
export type RangeId = (typeof RANGES)[number]["id"];
export type Bucket = "hour" | "day";
export const DEFAULT_RANGE: RangeId = "7d";

/* How many rows each breakdown card asks for (stats.summary's p_top). */
export const TOP_N = 10;
/* Percentage scale of the breakdown meters. */
export const PERCENT_MAX = 100;

export const STORAGE_KEYS = {
  site: "stats.site",
  range: "stats.range",
} as const;

/* Site ids: the same rule as the database check on stats.sites.id. */
export const APP_NAME = "Stats";
export const SITE_ID_MAX = 40;
export const SITE_NAME_MAX = 80;

/* The tracker the other apps load, and the CSP they need (shown in the snippet note). */
export const TRACKER_URL = "https://stats.tdouillard.fr/s.js";

export const CHART = {
  width: 800,
  height: 240,
  pad: { left: 84, right: 16, top: 16, bottom: 44 },
  /* Share of a bar slot the bar fills; the rest is the gap between bars. */
  barFill: 0.7,
  /* At most this many x labels; the chart labels every N-th bucket to stay within it. */
  maxLabels: 6,
  /* Radius of the visitors' dots, in viewBox units. */
  dotRadius: 3,
  /* Distance of the x labels from the bottom edge, and of the y label from the left edge. */
  labelGap: 8,
} as const;
