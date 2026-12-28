/* The app's version, under every page: the Hub kit's <hub-changelog> shows "Version x.y.z · What's new" and opens the changelog.
   The number is read from package.json: it is never typed here. */
import { version } from "../package.json";
import { h } from "./dom";
import { language } from "./i18n";

const FOOTER_CLASS = "stats-footer";
/* The key of the "seen" memory of the changelog panel (localStorage `hub.changelog.<id>`): the repository name. */
const CHANGELOG_APP_ID = "custom-web-analytics";

/* The kit's element (`hub/kit`, defined by defineHubElements in main.ts). */
interface HubChangelog extends HTMLElement {
  load: () => Promise<string>;
}

/* A separate chunk, fetched only when the panel opens. */
const loadChangelog = (): Promise<string> => import("../CHANGELOG.md?raw").then((m) => m.default);

/* Creates the line once. Later calls only pass the current language: the line and the panel update themselves. */
export function setupFooter(): void {
  const shell = document.querySelector(".stats-shell");
  if (!shell) return;
  let footer = shell.querySelector<HTMLElement>(`.${FOOTER_CLASS}`);
  if (!footer) {
    const changelog = document.createElement("hub-changelog") as HubChangelog;
    changelog.setAttribute("version", version);
    changelog.setAttribute("app-id", CHANGELOG_APP_ID);
    changelog.load = loadChangelog;
    footer = h("footer", { class: FOOTER_CLASS }, changelog);
    shell.appendChild(footer);
  }
  footer.querySelector("hub-changelog")?.setAttribute("lang", language());
}
