/* Loading, error and empty cards of the dashboard body. */
import { h, type Child } from "../dom";
import { t } from "../i18n";

export function loadingCard(): HTMLElement {
  return h(
    "div",
    { class: "pb-card pb-card--pad", role: "status" },
    h("p", { class: "pb-card__empty" }, t("state.loading")),
  );
}

export function errorCard(detail: string, onRetry: () => void): HTMLElement {
  return h(
    "div",
    { class: "pb-card pb-card--pad", role: "alert" },
    h("p", { class: "pb-card__empty" }, t("state.error"), " ", detail),
    h(
      "div",
      { class: "pb-btn-row" },
      h("button", { class: "pb-btn pb-btn--primary", type: "button", onclick: onRetry }, t("state.retry")),
    ),
  );
}

/* A centred message for "nothing to show yet"; `children` add an action or a note under the text. */
export function emptyCard(title: string, text: string, ...children: Child[]): HTMLElement {
  return h(
    "section",
    { class: "pb-card pb-card--pad" },
    h("div", { class: "pb-empty" }, h("h2", { class: "pb-card__title" }, title), h("p", {}, text), children),
  );
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
