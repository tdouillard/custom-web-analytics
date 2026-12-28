/* Boot: Pebble styles, the Hub's header and elements, then the gate. The dashboard is shown only to people signed in with access. */
import { applyTheme, defineHubElements, getLang, onPrefsChange } from "hub/kit";
// Pebble: the tokens and the components used by the header, the shell and the kit's elements.
import "shared-style-lib/pebble/src/css/tokens.css";
import "shared-style-lib/pebble/src/css/base.css";
import "shared-style-lib/pebble/src/css/shell.css";
import "shared-style-lib/pebble/src/css/surfaces.css";
import "shared-style-lib/pebble/src/css/button.css";
import "shared-style-lib/pebble/src/css/form.css";
import "shared-style-lib/pebble/src/css/dropdown.css";
import "shared-style-lib/pebble/src/css/menu.css";
import "shared-style-lib/pebble/src/css/appbar.css";
import "shared-style-lib/pebble/src/css/settings.css";
import "shared-style-lib/pebble/src/css/feedback.css";
import "shared-style-lib/pebble/src/css/control.css";
// The Hub kit's changelog panel (<hub-changelog>, the version line).
import "hub/kit/elements/changelog.css";
import "./app.css";
import { gateOf } from "./gate";
import { h } from "./dom";
import { noAccessElement, signedOutCard, unconfiguredCard } from "./gate-view";
import { setupFooter } from "./footer";
import { onHeaderAuth, setupHeader } from "./header";
import { language, setLanguage } from "./i18n";
import { mountDashboard } from "./dashboard/dashboard";
import { auth, hub, HUB_URL, isSupabaseConfigured } from "./services/hub";

function appRoot(): HTMLElement {
  const el = document.getElementById("app");
  if (!el) throw new Error("#app is missing from index.html");
  return el;
}

const view = appRoot();

/* A gate screen, centred in the page like the dashboard's view. */
function gateScreen(node: HTMLElement): void {
  view.replaceChildren(h("div", { class: "pb-view stats-gate" }, node));
}

/* Draws the screen the gate allows. Called at boot and whenever the language changes (the labels are translated). */
function render(): void {
  setupHeader(auth);
  setupFooter();
  switch (gateOf(auth, isSupabaseConfigured)) {
    case "unconfigured":
      gateScreen(unconfiguredCard());
      break;
    case "signedOut":
      gateScreen(signedOutCard(() => void auth.signIn()));
      break;
    case "noAccess":
      gateScreen(noAccessElement(HUB_URL));
      break;
    case "ready":
      mountDashboard(view, { client: hub, isAdmin: auth.role === "admin" });
      break;
  }
}

defineHubElements();
applyTheme();
setLanguage(getLang(auth.user));
document.documentElement.lang = language();
onHeaderAuth(auth);
onPrefsChange((prefs) => {
  applyTheme();
  if (setLanguage(prefs.lang)) {
    document.documentElement.lang = prefs.lang;
    render();
  }
});
render();
