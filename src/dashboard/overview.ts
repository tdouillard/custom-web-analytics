/* The "All sites" overview: totals across the sites, then one card per site with its chart. A card opens that site. */
import type { HubLang } from "hub/kit";
import { CHART_MINI, type Bucket } from "../config";
import { h } from "../dom";
import { t } from "../i18n";
import type { SeriesPoint, Site, Summary } from "./api";
import { chartLegend, seriesChart } from "./chart-card";
import { formatNumber } from "./format";

export interface SiteSummary {
  site: Site;
  summary: Summary;
  /* The series with every bucket of the period (fillSeries). */
  points: SeriesPoint[];
}

export interface OverviewTotals {
  views: number;
  visitors: number;
  /* The site with the most views, or null when no site has any. */
  top: Site | null;
}

/* Visitors add up per site: the daily hash includes the site, so one person on two sites counts on each. */
export function overviewTotals(entries: readonly SiteSummary[]): OverviewTotals {
  let views = 0;
  let visitors = 0;
  let top: SiteSummary | null = null;
  for (const entry of entries) {
    views += entry.summary.views;
    visitors += entry.summary.visitors;
    if (entry.summary.views > 0 && (!top || entry.summary.views > top.summary.views)) top = entry;
  }
  return { views, visitors, top: top?.site ?? null };
}

function nameOf(site: Site): string {
  return site.name || site.id;
}

function stat(label: string, value: string, hint?: string): HTMLElement {
  return h(
    "div",
    { class: "pb-card pb-stat" },
    h("span", { class: "pb-stat__cap" }, label),
    h("span", { class: "pb-stat__val stats-kpi-value" }, value),
    hint ? h("span", { class: "pb-stat__cap" }, hint) : null,
  );
}

function totalsRow(entries: readonly SiteSummary[], lang: HubLang): HTMLElement {
  const totals = overviewTotals(entries);
  return h(
    "div",
    { class: "pb-stats stats-kpi" },
    stat(t("overview.views"), formatNumber(totals.views, lang)),
    stat(t("overview.visitors"), formatNumber(totals.visitors, lang), t("overview.visitorsHint")),
    stat(t("overview.sites"), formatNumber(entries.length, lang)),
    stat(t("overview.topSite"), totals.top ? nameOf(totals.top) : t("kpi.none")),
  );
}

function siteCard(entry: SiteSummary, bucket: Bucket, lang: HubLang, onOpen: (id: string) => void): HTMLElement {
  const name = nameOf(entry.site);
  const meta = t("overview.cardMeta", {
    views: formatNumber(entry.summary.views, lang),
    visitors: formatNumber(entry.summary.visitors, lang),
  });
  return h(
    "button",
    {
      class: "pb-card stats-site-card",
      type: "button",
      "aria-label": t("overview.open", { name }),
      onclick: () => onOpen(entry.site.id),
    },
    h(
      "span",
      { class: "pb-card__head stats-site-card__head" },
      h("span", { class: "pb-card__title stats-site-card__name" }, name),
      h("span", { class: "pb-card__meta" }, meta),
    ),
    h(
      "span",
      { class: "stats-chart-wrap stats-site-card__chart" },
      seriesChart(entry.points, bucket, lang, t("overview.chart", { name }), CHART_MINI),
    ),
  );
}

/* The overview as body nodes: the totals, then the cards (in the order of the sites), with the chart legend once. */
export function overviewNodes(
  entries: readonly SiteSummary[],
  bucket: Bucket,
  lang: HubLang,
  onOpen: (id: string) => void,
): HTMLElement[] {
  return [
    totalsRow(entries, lang),
    h(
      "section",
      { class: "stats-overview", "aria-label": t("overview.title") },
      h(
        "div",
        { class: "stats-overview__head" },
        h("h2", { class: "pb-card__title" }, t("overview.title")),
        chartLegend(),
      ),
      h(
        "div",
        { class: "stats-grid" },
        entries.map((entry) => siteCard(entry, bucket, lang, onOpen)),
      ),
    ),
  ];
}
