/* The screens shown before the dashboard: not configured, signed out, no access. */
import { APP_NAME } from "./config";
import { h } from "./dom";
import { t } from "./i18n";

/* The Hub's element for a user without access (kit: `hub-no-access`). `{app}` in the text is replaced by app-name. */
interface HubNoAccess extends HTMLElement {
  labels: Record<string, string>;
}

export function unconfiguredCard(): HTMLElement {
  return h(
    "section",
    { class: "pb-card pb-card--pad stats-gate-card", role: "alert" },
    h("h1", { class: "pb-card__title" }, t("gate.unconfigured.title")),
    h("p", {}, t("gate.unconfigured.text")),
  );
}

/* One primary action. Nothing is redirected on load: the user chooses to sign in. */
export function signedOutCard(onSignIn: () => void): HTMLElement {
  return h(
    "section",
    { class: "pb-card pb-card--pad stats-gate-card" },
    h("h1", { class: "pb-card__title" }, t("gate.signedOut.title")),
    h("p", { class: "pb-view__sub" }, t("gate.signedOut.text")),
    h(
      "button",
      { class: "pb-btn pb-btn--primary pb-btn--block", type: "button", onclick: onSignIn },
      t("gate.signedOut.button"),
    ),
  );
}

export function noAccessElement(hubUrl: string): HTMLElement {
  const el = document.createElement("hub-no-access") as HubNoAccess;
  el.setAttribute("hub-url", hubUrl);
  el.setAttribute("app-name", APP_NAME);
  el.labels = {
    title: t("gate.noAccess.title"),
    text: t("gate.noAccess.text"),
    back: t("gate.noAccess.back"),
  };
  return el;
}
