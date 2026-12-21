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

/* The site picker's "All sites" entry: the overview. Site ids cannot contain "*" (SITE_ID_PATTERN), so it never clashes. */
export const ALL_SITES = "*";
/* The overview shows only the totals and the series of each site: it asks stats.summary for no breakdown rows. */
export const OVERVIEW_TOP = 0;

export interface ChartLayout {
  width: number;
  height: number;
  pad: { left: number; right: number; top: number; bottom: number };
  /* Share of a bar slot the bar fills; the rest is the gap between bars. */
  barFill: number;
  /* At most this many x labels; the chart labels every N-th bucket to stay within it. */
  maxLabels: number;
  /* Radius of the visitors' dots, in viewBox units. */
  dotRadius: number;
  /* Distance of the x labels from the bottom edge, and of the y label from the left edge. */
  labelGap: number;
}

export const CHART: ChartLayout = {
  width: 800,
  height: 240,
  pad: { left: 84, right: 16, top: 16, bottom: 44 },
  barFill: 0.7,
  maxLabels: 6,
  dotRadius: 3,
  labelGap: 8,
};

/* The small chart of each site card on the overview: same viewBox width (same text size), taller, fewer labels. */
export const CHART_MINI: ChartLayout = {
  ...CHART,
  height: 340,
  pad: { left: 64, right: 16, top: 16, bottom: 48 },
  maxLabels: 3,
  dotRadius: 5,
};
