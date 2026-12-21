import { describe, expect, it, vi } from "vitest";
import { CHART, CHART_MINI } from "../../src/config";
import { barChart, type ChartOptions } from "../../src/dashboard/chart";
import type { SeriesPoint } from "../../src/dashboard/api";

const points: SeriesPoint[] = [
  { t: "2026-12-19T00:00:00", views: 4, visitors: 2 },
  { t: "2026-12-20T00:00:00", views: 0, visitors: 0 },
  { t: "2026-12-21T00:00:00", views: 10, visitors: 6 },
];

function options(overrides: Partial<ChartOptions> = {}): ChartOptions {
  return {
    ariaLabel: "Views over time",
    label: (t) => t.slice(8, 10),
    title: (p) => `${p.t}: ${p.views} views, ${p.visitors} visitors`,
    format: (value) => String(value),
    ...overrides,
  };
}

describe("barChart", () => {
  it("draws one bar per point, each with a tooltip", () => {
    const svg = barChart(points, options());
    const bars = svg.querySelectorAll("rect.stats-bar");
    expect(bars).toHaveLength(points.length);
    expect(svg.querySelectorAll("rect")).toHaveLength(points.length);
    const titles = Array.from(bars).map((bar) => bar.querySelector("title")?.textContent);
    expect(titles).toEqual([
      "2026-12-19T00:00:00: 4 views, 2 visitors",
      "2026-12-20T00:00:00: 0 views, 0 visitors",
      "2026-12-21T00:00:00: 10 views, 6 visitors",
    ]);
  });

  it("scales the bars to the largest value and keeps the viewBox", () => {
    const svg = barChart(points, options());
    expect(svg.getAttribute("viewBox")).toBe(`0 0 ${CHART.width} ${CHART.height}`);
    const heights = Array.from(svg.querySelectorAll("rect.stats-bar")).map((bar) => Number(bar.getAttribute("height")));
    expect(heights[2]).toBeGreaterThan(heights[0] ?? 0);
    expect(heights[1]).toBe(0);
  });

  it("takes the sizes of the given layout", () => {
    const svg = barChart(points, options({ layout: CHART_MINI }));
    expect(svg.getAttribute("viewBox")).toBe(`0 0 ${CHART_MINI.width} ${CHART_MINI.height}`);
    expect(svg.querySelector("circle")?.getAttribute("r")).toBe(String(CHART_MINI.dotRadius));
  });

  it("draws one dot per point for the visitors and a line through them", () => {
    const svg = barChart(points, options());
    expect(svg.querySelectorAll("circle.stats-dot")).toHaveLength(points.length);
    expect(svg.querySelector("polyline.stats-line")?.getAttribute("points")?.split(" ")).toHaveLength(points.length);
  });

  it("labels every N-th bucket so there are at most the configured number of labels", () => {
    const many: SeriesPoint[] = Array.from({ length: 13 }, (_, i) => ({
      t: `2026-12-${String(i + 1).padStart(2, "0")}T00:00:00`,
      views: i,
      visitors: 0,
    }));
    const label = vi.fn((t: string) => t.slice(8, 10));
    const svg = barChart(many, options({ label }));
    const xLabels = svg.querySelectorAll('text[text-anchor="middle"]');
    expect(xLabels.length).toBeLessThanOrEqual(CHART.maxLabels);
    expect(Array.from(xLabels).map((el) => el.textContent)).toEqual(["01", "04", "07", "10", "13"]);
  });

  it("writes the top gridline label from the largest views value", () => {
    const format = vi.fn((value: number) => `max ${value}`);
    const svg = barChart(points, options({ format }));
    expect(format).toHaveBeenCalledWith(10);
    expect(svg.textContent).toContain("max 10");
  });

  it("draws an empty chart for no points", () => {
    const svg = barChart([], options());
    expect(svg.querySelectorAll("rect")).toHaveLength(0);
    expect(svg.getAttribute("role")).toBe("img");
  });
});
