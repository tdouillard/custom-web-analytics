/* The views-over-time chart: an SVG with a viewBox, so it scales with its card. Pure: the caller formats labels and tooltips. */
import { CHART, type ChartLayout } from "../config";
import { svgEl } from "../dom";
import type { SeriesPoint } from "./api";

export interface ChartOptions {
  ariaLabel: string;
  /* The x label of a bucket, from its wall-clock string. */
  label: (t: string) => string;
  /* The tooltip of a bar. */
  title: (point: SeriesPoint) => string;
  /* The y label of the top gridline (the largest views value). */
  format: (value: number) => string;
  /* Sizes of the chart; the full-width chart by default. */
  layout?: ChartLayout;
}

/* One bar per point (views), a line and a dot per point (visitors, on the same scale), and x labels every N buckets. */
export function barChart(points: readonly SeriesPoint[], options: ChartOptions): SVGSVGElement {
  const layout = options.layout ?? CHART;
  const { width, height } = layout;
  const { left, right, top, bottom } = layout.pad;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const baseline = top + plotHeight;
  const max = Math.max(1, ...points.map((p) => p.views));
  const slot = plotWidth / Math.max(1, points.length);
  const barWidth = slot * layout.barFill;
  const yOf = (value: number): number => baseline - (plotHeight * value) / max;
  const centreOf = (index: number): number => left + index * slot + slot / 2;
  const every = Math.max(1, Math.ceil(points.length / layout.maxLabels));

  const bars = points.map((p, i) => {
    const y = yOf(p.views);
    return svgEl(
      "rect",
      {
        class: "stats-bar",
        x: left + i * slot + (slot - barWidth) / 2,
        y,
        width: barWidth,
        height: baseline - y,
      },
      svgEl("title", {}, options.title(p)),
    );
  });
  const line = points.map((p, i) => `${centreOf(i)},${yOf(p.visitors)}`).join(" ");
  const dots = points.map((p, i) =>
    svgEl("circle", { class: "stats-dot", cx: centreOf(i), cy: yOf(p.visitors), r: layout.dotRadius }),
  );
  const labels = points.flatMap((p, i) =>
    i % every === 0
      ? [
          svgEl(
            "text",
            { class: "stats-axis", x: centreOf(i), y: height - layout.labelGap, "text-anchor": "middle" },
            options.label(p.t),
          ),
        ]
      : [],
  );

  const svg = svgEl(
    "svg",
    { class: "stats-chart", viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": options.ariaLabel },
    svgEl("line", { class: "stats-base", x1: left, x2: width - right, y1: baseline, y2: baseline }),
    svgEl(
      "text",
      { class: "stats-axis", x: left - layout.labelGap, y: top, "text-anchor": "end", "dominant-baseline": "hanging" },
      options.format(max),
    ),
    ...bars,
    svgEl("polyline", { class: "stats-line", points: line, fill: "none" }),
    ...dots,
    ...labels,
  );
  return svg as SVGSVGElement;
}
