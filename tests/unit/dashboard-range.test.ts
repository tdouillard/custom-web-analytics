import { describe, expect, it } from "vitest";
import { fillSeries, rangeOf, wallMs } from "../../src/dashboard/range";

describe("rangeOf", () => {
  const now = new Date("2026-12-21T14:30:00.000Z");

  it("uses the last 24 hours with hour buckets", () => {
    expect(rangeOf("24h", now)).toEqual({
      from: "2026-12-20T14:30:00.000Z",
      to: "2026-12-21T14:30:00.000Z",
      bucket: "hour",
    });
  });

  it("starts the day presets at the start of the first day, in UTC", () => {
    expect(rangeOf("7d", now, "UTC")).toEqual({
      from: "2026-12-15T00:00:00.000Z",
      to: "2026-12-21T14:30:00.000Z",
      bucket: "day",
    });
    expect(rangeOf("30d", now, "UTC").from).toBe("2026-11-22T00:00:00.000Z");
    expect(rangeOf("90d", now, "UTC").bucket).toBe("day");
  });

  it("starts the day presets at local midnight of the given time zone", () => {
    // 15:30 in Paris on 21 December (UTC+1): the first of the 7 days starts at Paris midnight 15 December.
    expect(rangeOf("7d", now, "Europe/Paris").from).toBe("2026-12-14T23:00:00.000Z");
  });
});

describe("wallMs", () => {
  it("reads the wall clock of a time zone, summer time included", () => {
    expect(wallMs(Date.parse("2026-07-01T12:00:00Z"), "Europe/Paris")).toBe(Date.UTC(2026, 6, 1, 14, 0, 0));
    expect(wallMs(Date.parse("2026-07-01T12:00:00Z"), "UTC")).toBe(Date.UTC(2026, 6, 1, 12, 0, 0));
  });
});

describe("fillSeries", () => {
  it("adds a zero point for each missing hour, in order", () => {
    const series = [{ t: "2026-12-21T01:00:00", views: 3, visitors: 2 }];
    const filled = fillSeries(series, "2026-12-21T00:30:00Z", "2026-12-21T04:00:00Z", "hour", "UTC");
    expect(filled).toEqual([
      { t: "2026-12-21T00:00:00", views: 0, visitors: 0 },
      { t: "2026-12-21T01:00:00", views: 3, visitors: 2 },
      { t: "2026-12-21T02:00:00", views: 0, visitors: 0 },
      { t: "2026-12-21T03:00:00", views: 0, visitors: 0 },
    ]);
  });

  it("gives seven days for a 7-day range, with the server's days in place", () => {
    const series = [{ t: "2026-12-18T00:00:00", views: 5, visitors: 4 }];
    const filled = fillSeries(series, "2026-12-15T00:00:00Z", "2026-12-21T14:30:00Z", "day", "UTC");
    expect(filled).toHaveLength(7);
    expect(filled[0]?.t).toBe("2026-12-15T00:00:00");
    expect(filled[6]?.t).toBe("2026-12-21T00:00:00");
    expect(filled[3]).toEqual({ t: "2026-12-18T00:00:00", views: 5, visitors: 4 });
    expect(filled.reduce((sum, p) => sum + p.views, 0)).toBe(5);
  });

  it("keys the days by the wall clock of the time zone", () => {
    const filled = fillSeries([], "2026-12-14T23:00:00Z", "2026-12-21T14:30:00Z", "day", "Europe/Paris");
    expect(filled.map((p) => p.t)).toEqual([
      "2026-12-15T00:00:00",
      "2026-12-16T00:00:00",
      "2026-12-17T00:00:00",
      "2026-12-18T00:00:00",
      "2026-12-19T00:00:00",
      "2026-12-20T00:00:00",
      "2026-12-21T00:00:00",
    ]);
  });

  it("returns nothing for an empty interval", () => {
    expect(fillSeries([], "2026-12-21T10:00:00Z", "2026-12-21T10:00:00Z", "hour", "UTC")).toEqual([]);
  });
});
