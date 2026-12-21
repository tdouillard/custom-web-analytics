/* Locale formats: numbers and dates follow the Hub language. Server dates are wall-clock strings, shown as UTC. */
import type { HubLang } from "hub/kit";
import { PERCENT_MAX, type Bucket } from "../config";

const numberFormats = new Map<string, Intl.NumberFormat>();

function numberFormat(lang: HubLang, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const cacheKey = `${lang}|${JSON.stringify(options)}`;
  let format = numberFormats.get(cacheKey);
  if (!format) {
    format = new Intl.NumberFormat(lang, options);
    numberFormats.set(cacheKey, format);
  }
  return format;
}

export function formatNumber(value: number, lang: HubLang): string {
  return numberFormat(lang).format(value);
}

/* One decimal, as in "2.4 views per visitor". */
export function formatRatio(value: number, lang: HubLang): string {
  return numberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);
}

/* A share of `total` as a whole number from 0 to PERCENT_MAX (0 when there is nothing to share). */
export function shareOf(part: number, total: number): number {
  return total > 0 ? Math.min(PERCENT_MAX, Math.round((part / total) * PERCENT_MAX)) : 0;
}

export function formatPercent(share: number, lang: HubLang): string {
  return numberFormat(lang, { style: "percent", maximumFractionDigits: 0 }).format(share / PERCENT_MAX);
}

/* A bucket of the series ("2026-12-21T14:00:00", a UTC wall clock) as an axis label, or as a tooltip when `long`. */
export function formatBucket(t: string, lang: HubLang, bucket: Bucket, long: boolean): string {
  const instant = new Date(`${t.slice(0, 19)}Z`);
  const day: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  const hour: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  const options = bucket === "day" ? day : long ? { ...day, ...hour } : hour;
  return new Intl.DateTimeFormat(lang, { ...options, timeZone: "UTC" }).format(instant);
}
