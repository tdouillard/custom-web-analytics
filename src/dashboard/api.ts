/* Data layer: the only place that talks to the API. Shapes follow stats.summary and the stats.sites table (supabase/schema.sql). */
import type { SupabaseClient } from "hub/kit";
import type { Bucket } from "../config";

export type DataClient = Pick<SupabaseClient, "rest">;

export interface Site {
  id: string;
  name: string;
  origins: string[];
}

export interface Row {
  key: string;
  count: number;
}

export interface SeriesPoint {
  t: string;
  views: number;
  visitors: number;
}

export interface Summary {
  views: number;
  visitors: number;
  series: SeriesPoint[];
  pages: Row[];
  referrers: Row[];
  browsers: Row[];
  os: Row[];
  devices: Row[];
  langs: Row[];
  timezones: Row[];
}

export interface SummaryQuery {
  site: string;
  from: string;
  to: string;
  bucket: Bucket;
  tz: string;
  top: number;
}

export function listSites(client: DataClient): Promise<Site[]> {
  return client.rest("/sites?select=id,name,origins&order=id");
}

export function fetchSummary(client: DataClient, query: SummaryQuery): Promise<Summary> {
  return client.rest("/rpc/summary", {
    method: "POST",
    body: {
      p_site: query.site,
      p_from: query.from,
      p_to: query.to,
      p_bucket: query.bucket,
      p_tz: query.tz,
      p_top: query.top,
    },
  });
}

/* Insert or update one site (the admin policy on stats.sites allows it; the Prefer header makes it an upsert). */
export function saveSite(client: DataClient, site: Site): Promise<unknown> {
  return client.rest("/sites", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: site,
  });
}

export function deleteSite(client: DataClient, id: string): Promise<unknown> {
  return client.rest(`/sites?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}
