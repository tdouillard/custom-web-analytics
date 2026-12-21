/* The views-over-time card: the chart plus its legend. */
import type { HubLang } from "hub/kit";
import type { Bucket, ChartLayout } from "../config";
import { h } from "../dom";
import { t } from "../i18n";
import { barChart } from "./chart";
import type { SeriesPoint } from "./api";
import { formatBucket, formatNumber } from "./format";

/* The chart with the labels and tooltips of the language; `layout` picks the full-width or the small (overview) size. */
export function seriesChart(
  points: readonly SeriesPoint[],
  bucket: Bucket,
  lang: HubLang,
  ariaLabel: string,
  layout?: ChartLayout,
): SVGSVGElement {
  return barChart(points, {
    ariaLabel,
    label: (wall) => formatBucket(wall, lang, bucket, false),
    title: (p) =>
      t("chart.tooltip", {
        date: formatBucket(p.t, lang, bucket, true),
        views: formatNumber(p.views, lang),
        visitors: formatNumber(p.visitors, lang),
      }),
    format: (value) => formatNumber(value, lang),
    layout,
  });
}

/* The legend of the chart: a key for the views and one for the visitors. */
export function chartLegend(): HTMLElement {
  return h(
    "span",
    { class: "stats-legend pb-card__meta" },
    h("span", { class: "stats-key stats-key--views", "aria-hidden": "true" }),
    t("chart.views"),
    h("span", { class: "stats-key stats-key--visitors", "aria-hidden": "true" }),
    t("chart.visitors"),
  );
}

export function chartCard(points: readonly SeriesPoint[], bucket: Bucket, lang: HubLang): HTMLElement {
  const chart = seriesChart(points, bucket, lang, t("chart.title"));
  return h(
    "section",
    { class: "pb-card stats-chart-card" },
    h("div", { class: "pb-card__head" }, h("h2", { class: "pb-card__title" }, t("chart.title")), chartLegend()),
    h("div", { class: "stats-chart-wrap pb-card--pad" }, chart),
  );
}
