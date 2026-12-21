/* Periods and time buckets. Buckets are computed on the wall clock of a time zone, like the server does (date_trunc … at time zone). */
import { DAY_MS, HOUR_MS, RANGES, SECOND_MS, type Bucket, type RangeId } from "../config";
import type { SeriesPoint } from "./api";

export interface Range {
  from: string;
  to: string;
  bucket: Bucket;
}

const partFormats = new Map<string, Intl.DateTimeFormat>();

function partsFormat(tz: string): Intl.DateTimeFormat {
  let format = partFormats.get(tz);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partFormats.set(tz, format);
  }
  return format;
}

/* The wall clock of `ms` in `tz`, written as if it were UTC (so it can be floored and stepped without time zone maths). */
export function wallMs(ms: number, tz: string): number {
  const parts = partsFormat(tz).formatToParts(new Date(ms));
  const part = (type: Intl.DateTimeFormatPartTypes): number => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
}

function floorTo(value: number, step: number): number {
  return value - (value % step);
}

function keyOf(wall: number): string {
  return new Date(wall).toISOString().slice(0, 19);
}

/* The period ending now: 24 hours for "24h" (hour buckets); for the day presets, whole days from local midnight. */
export function rangeOf(preset: RangeId, now: Date, tz = "UTC"): Range {
  const spec = RANGES.find((r) => r.id === preset) ?? RANGES[1];
  const nowMs = now.getTime();
  const to = new Date(nowMs).toISOString();
  if (spec.bucket === "hour") {
    return { from: new Date(nowMs - spec.count * HOUR_MS).toISOString(), to, bucket: "hour" };
  }
  const whole = nowMs - (nowMs % SECOND_MS);
  const wall = wallMs(whole, tz);
  const startWall = floorTo(wall - (spec.count - 1) * DAY_MS, DAY_MS);
  const offset = wall - whole;
  return { from: new Date(startWall - offset).toISOString(), to, bucket: "day" };
}

/* The series with a zero point for every bucket of [from, to) that the server did not return, in order. */
export function fillSeries(
  series: readonly SeriesPoint[],
  from: string,
  to: string,
  bucket: Bucket,
  tz = "UTC",
): SeriesPoint[] {
  const step = bucket === "hour" ? HOUR_MS : DAY_MS;
  const byKey = new Map(series.map((p) => [p.t.slice(0, 19), p]));
  const start = floorTo(wallMs(Date.parse(from), tz), step);
  const end = wallMs(Date.parse(to), tz);
  const points: SeriesPoint[] = [];
  for (let wall = start; wall < end; wall += step) {
    const key = keyOf(wall);
    const found = byKey.get(key);
    points.push({ t: key, views: found?.views ?? 0, visitors: found?.visitors ?? 0 });
  }
  return points;
}
