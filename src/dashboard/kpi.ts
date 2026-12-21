/* The four headline figures of the selected period. */
import type { HubLang } from "hub/kit";
import { h } from "../dom";
import { t } from "../i18n";
import type { Summary } from "./api";
import { formatNumber, formatRatio } from "./format";

function stat(label: string, value: string, hint?: string, extra = ""): HTMLElement {
  return h(
    "div",
    { class: `pb-card pb-stat ${extra}`.trim() },
    h("span", { class: "pb-stat__cap" }, label),
    h("span", { class: "pb-stat__val stats-kpi-value" }, value),
    hint ? h("span", { class: "pb-stat__cap" }, hint) : null,
  );
}

export function kpiRow(summary: Summary, lang: HubLang): HTMLElement {
  const perVisitor = summary.visitors > 0 ? formatRatio(summary.views / summary.visitors, lang) : t("kpi.none");
  const topPage = summary.pages[0]?.key || t("kpi.none");
  return h(
    "div",
    { class: "pb-stats stats-kpi" },
    stat(t("kpi.views"), formatNumber(summary.views, lang)),
    stat(t("kpi.visitors"), formatNumber(summary.visitors, lang), t("kpi.visitorsHint")),
    stat(t("kpi.perVisitor"), perVisitor),
    stat(t("kpi.topPage"), topPage, undefined, "stats-kpi-top"),
  );
}
