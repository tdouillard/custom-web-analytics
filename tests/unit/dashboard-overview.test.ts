import { describe, expect, it, vi } from "vitest";
import { ALL_SITES, CHART_MINI, SITE_ID_MAX } from "../../src/config";
import type { Summary } from "../../src/dashboard/api";
import { filtersBar } from "../../src/dashboard/filters";
import { overviewNodes, overviewTotals, type SiteSummary } from "../../src/dashboard/overview";
import { siteIdValid } from "../../src/dashboard/sites";

function summary(views: number, visitors: number): Summary {
  return {
    views,
    visitors,
    series: [],
    pages: [],
    referrers: [],
    browsers: [],
    os: [],
    devices: [],
    langs: [],
    timezones: [],
  };
}

function entry(id: string, views: number, visitors: number, name = ""): SiteSummary {
  return {
    site: { id, name, origins: [] },
    summary: summary(views, visitors),
    points: [
      { t: "2026-12-20T00:00:00", views: Math.floor(views / 2), visitors: Math.floor(visitors / 2) },
      { t: "2026-12-21T00:00:00", views: Math.ceil(views / 2), visitors: Math.ceil(visitors / 2) },
    ],
  };
}

describe("overviewTotals", () => {
  it("adds up views and visitors and names the most viewed site", () => {
    const totals = overviewTotals([entry("a", 3, 2), entry("b", 10, 4), entry("c", 0, 0)]);
    expect(totals).toEqual({ views: 13, visitors: 6, top: { id: "b", name: "", origins: [] } });
  });

  it("has no top site when nothing was viewed", () => {
    expect(overviewTotals([entry("a", 0, 0)]).top).toBeNull();
    expect(overviewTotals([])).toEqual({ views: 0, visitors: 0, top: null });
  });
});

describe("overviewNodes", () => {
  it("draws one card per site, in order, each with a small chart", () => {
    const [totals, section] = overviewNodes([entry("a", 3, 2, "Alpha"), entry("b", 10, 4)], "day", "en", () => {});
    expect(totals?.querySelectorAll(".pb-stat")).toHaveLength(4);
    const cards = section?.querySelectorAll("button.stats-site-card") ?? [];
    expect(Array.from(cards).map((c) => c.querySelector(".stats-site-card__name")?.textContent)).toEqual([
      "Alpha",
      "b",
    ]);
    const svg = cards[0]?.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe(`0 0 ${CHART_MINI.width} ${CHART_MINI.height}`);
    expect(svg?.querySelectorAll("rect.stats-bar")).toHaveLength(2);
  });

  it("opens the site of the card that is clicked", () => {
    const onOpen = vi.fn();
    const [, section] = overviewNodes([entry("a", 1, 1), entry("b", 2, 1)], "day", "en", onOpen);
    section?.querySelectorAll<HTMLButtonElement>("button.stats-site-card")[1]?.click();
    expect(onOpen).toHaveBeenCalledWith("b");
  });
});

describe("All sites entry", () => {
  it("can never be a site id", () => {
    expect(siteIdValid(ALL_SITES)).toBe(false);
    expect(ALL_SITES.length).toBeLessThanOrEqual(SITE_ID_MAX);
  });

  it("comes first in the site picker and can be selected", () => {
    const filters = filtersBar({ onSite: () => {}, onRange: () => {}, onRefresh: () => {} });
    filters.setSites([{ id: "a", name: "Alpha", origins: [] }], ALL_SITES);
    const select = filters.el.querySelector("select");
    expect(Array.from(select?.options ?? []).map((o) => o.value)).toEqual([ALL_SITES, "a"]);
    expect(select?.value).toBe(ALL_SITES);
  });
});
