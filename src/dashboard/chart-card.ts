/* The views-over-time card: the chart plus its legend. */
import type { HubLang } from "hub/kit";
import type { Bucket } from "../config";
import { h } from "../dom";
import { t } from "../i18n";
import { barChart } from "./chart";
import type { SeriesPoint } from "./api";
import { formatBucket, formatNumber } from "./format";

export function chartCard(points: readonly SeriesPoint[], bucket: Bucket, lang: HubLang): HTMLElement {
  const chart = barChart(points, {
    ariaLabel: t("chart.title"),
    label: (wall) => formatBucket(wall, lang, bucket, false),
    title: (p) =>
      t("chart.tooltip", {
        date: formatBucket(p.t, lang, bucket, true),
        views: formatNumber(p.views, lang),
        visitors: formatNumber(p.visitors, lang),
      }),
    format: (value) => formatNumber(value, lang),
  });
  return h(
    "section",
    { class: "pb-card stats-chart-card" },
    h(
      "div",
      { class: "pb-card__head" },
      h("h2", { class: "pb-card__title" }, t("chart.title")),
      h(
        "span",
        { class: "stats-legend pb-card__meta" },
        h("span", { class: "stats-key stats-key--views", "aria-hidden": "true" }),
        t("chart.views"),
        h("span", { class: "stats-key stats-key--visitors", "aria-hidden": "true" }),
        t("chart.visitors"),
      ),
    ),
    h("div", { class: "stats-chart-wrap pb-card--pad" }, chart),
  );
}
