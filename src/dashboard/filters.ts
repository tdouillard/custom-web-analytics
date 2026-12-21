/* The filter bar: the site, the period (a segmented control) and a refresh button. */
import { ALL_SITES, RANGES, type RangeId } from "../config";
import { h } from "../dom";
import { t, type MessageKey } from "../i18n";
import type { Site } from "./api";

export interface FilterHandlers {
  onSite(id: string): void;
  onRange(id: RangeId): void;
  onRefresh(): void;
}

export interface Filters {
  el: HTMLElement;
  setSites(sites: readonly Site[], selected: string): void;
  setRange(id: RangeId): void;
}

const RANGE_KEYS: Record<RangeId, MessageKey> = {
  "24h": "range.24h",
  "7d": "range.7d",
  "30d": "range.30d",
  "90d": "range.90d",
};

export function filtersBar(handlers: FilterHandlers): Filters {
  const select = h("select", {
    class: "pb-select",
    "aria-label": t("filter.site"),
    onchange: (event: Event) => handlers.onSite((event.target as HTMLSelectElement).value),
  });
  const buttons = RANGES.map((r) =>
    h(
      "button",
      { type: "button", "data-range": r.id, "aria-pressed": "false", onclick: () => handlers.onRange(r.id) },
      t(RANGE_KEYS[r.id]),
    ),
  );
  const period = h("div", { class: "pb-seg stats-range", role: "group", "aria-label": t("filter.period") }, buttons);
  const el = h(
    "div",
    { class: "stats-filters" },
    h("label", { class: "stats-field" }, select),
    period,
    h(
      "button",
      { class: "pb-btn pb-btn--ghost stats-refresh", type: "button", onclick: () => handlers.onRefresh() },
      t("filter.refresh"),
    ),
  );

  return {
    el,
    setSites(sites, selected) {
      el.hidden = sites.length === 0;
      select.replaceChildren(
        h("option", { value: ALL_SITES, selected: selected === ALL_SITES }, t("filter.allSites")),
        ...sites.map((s) => h("option", { value: s.id, selected: s.id === selected }, s.name || s.id)),
      );
      select.value = selected;
    },
    setRange(id) {
      for (const button of buttons) {
        button.setAttribute("aria-pressed", String(button.dataset.range === id));
      }
    },
  };
}
