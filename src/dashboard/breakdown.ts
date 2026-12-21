/* The breakdown cards: top rows of each dimension, each with its share of the views. */
import type { HubLang } from "hub/kit";
import { PERCENT_MAX } from "../config";
import { h } from "../dom";
import { t, type MessageKey } from "../i18n";
import type { Row, Summary } from "./api";
import { formatNumber, formatPercent, shareOf } from "./format";

type Dimension = "pages" | "referrers" | "browsers" | "os" | "devices" | "langs" | "timezones";

const DIMENSIONS: readonly { id: Dimension; title: MessageKey }[] = [
  { id: "pages", title: "breakdown.pages" },
  { id: "referrers", title: "breakdown.referrers" },
  { id: "browsers", title: "breakdown.browsers" },
  { id: "os", title: "breakdown.os" },
  { id: "devices", title: "breakdown.devices" },
  { id: "langs", title: "breakdown.langs" },
  { id: "timezones", title: "breakdown.timezones" },
];

const DEVICE_LABELS: Record<string, MessageKey> = {
  phone: "device.phone",
  tablet: "device.tablet",
  desktop: "device.desktop",
};

/* An empty key is a visitor without referrer (direct), or a value the hit did not carry (unknown). */
function labelOf(dimension: Dimension, key: string): string {
  const device = DEVICE_LABELS[key];
  if (dimension === "devices" && device) return t(device);
  if (key !== "") return key;
  return t(dimension === "referrers" ? "row.direct" : "row.unknown");
}

function rowEl(dimension: Dimension, row: Row, total: number, lang: HubLang): HTMLElement {
  const share = shareOf(row.count, total);
  return h(
    "li",
    { class: "stats-row" },
    h("span", { class: "stats-row__label" }, labelOf(dimension, row.key)),
    h("span", { class: "stats-row__count" }, formatNumber(row.count, lang)),
    h("span", { class: "stats-row__share pb-card__meta" }, formatPercent(share, lang)),
    h("progress", { class: "stats-meter", max: PERCENT_MAX, value: share, "aria-hidden": "true" }),
  );
}

function cardEl(
  dimension: Dimension,
  title: MessageKey,
  rows: readonly Row[],
  total: number,
  lang: HubLang,
): HTMLElement {
  return h(
    "section",
    { class: "pb-card stats-breakdown" },
    h("div", { class: "pb-card__head" }, h("h2", { class: "pb-card__title" }, t(title))),
    rows.length > 0
      ? h(
          "ul",
          { class: "stats-rows" },
          rows.map((row) => rowEl(dimension, row, total, lang)),
        )
      : h("p", { class: "pb-card__empty" }, t("state.noRows")),
  );
}

export function breakdownGrid(summary: Summary, lang: HubLang): HTMLElement {
  return h(
    "div",
    { class: "stats-grid" },
    DIMENSIONS.map((d) => cardEl(d.id, d.title, summary[d.id], summary.views, lang)),
  );
}
