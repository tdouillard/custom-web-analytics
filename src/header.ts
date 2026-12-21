/* The Hub's header (`hub-app-header`): the account menu gets the sign-in state and the labels of the current language. */
import type { HubAuth } from "hub/kit";
import { t } from "./i18n";

/* The kit's element: `auth` and `labels` go to its account menu, which is exposed as `menu`. */
interface HubHeader extends HTMLElement {
  auth: HubAuth | null;
  labels: Record<string, string>;
  readonly menu?: HTMLElement | null;
}

export function setupHeader(auth: HubAuth): void {
  const header = document.querySelector<HubHeader>("hub-app-header");
  if (!header) return;
  header.auth = auth;
  header.labels = {
    signIn: t("header.signIn"),
    signOut: t("header.signOut"),
    account: t("header.account"),
    openHub: t("header.openHub"),
    language: t("header.language"),
    theme: t("header.theme"),
    light: t("header.light"),
    dark: t("header.dark"),
    menu: t("header.menu"),
    signedInAs: t("header.signedInAs"),
    notSignedIn: t("header.notSignedIn"),
  };
  // The stats app has no settings page: hide the menu's Settings item.
  header.menu?.setAttribute("no-settings", "");
}

/* Sign-in and sign-out come from the header's menu; both go through the Hub's session. */
export function onHeaderAuth(auth: HubAuth): void {
  const header = document.querySelector("hub-app-header");
  header?.addEventListener("hub-signin", () => void auth.signIn());
  header?.addEventListener("hub-signout", () => void auth.signOut());
}
