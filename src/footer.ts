/* The app's version, under every page: the Hub kit's <hub-changelog> shows "Version x.y.z · What's new" and opens the changelog.
   The number is read from package.json: it is never typed here. */
import { version } from "../package.json";
import type { HubLang } from "hub/kit";
import { h } from "./dom";
import { language } from "./i18n";

const FOOTER_CLASS = "stats-footer";
/* The key of the "seen" memory of the changelog panel (localStorage `hub.changelog.<id>`): the repository name. */
const CHANGELOG_APP_ID = "custom-web-analytics";

/* The kit's element (`hub/kit`, defined by defineHubElements in main.ts). */
interface HubChangelog extends HTMLElement {
  load: (lang: HubLang) => Promise<string>;
}

/* One changelog per language, each a separate chunk, fetched only when the panel opens and the language needs it. */
const CHANGELOG_FILES: Record<HubLang, () => Promise<{ default: string }>> = {
  en: () => import("../CHANGELOG.md?raw"),
  fr: () => import("../CHANGELOG.fr.md?raw"),
  de: () => import("../CHANGELOG.de.md?raw"),
};

/* The languages that have a translation: the kit's `langs` attribute ("fr de"). */
const TRANSLATED: HubLang[] = (Object.keys(CHANGELOG_FILES) as HubLang[]).filter((lang) => lang !== "en");

const loadChangelog = (lang: HubLang): Promise<string> => CHANGELOG_FILES[lang]().then((m) => m.default);

/* Creates the line once. Later calls only pass the current language: the line and the panel update themselves. */
export function setupFooter(): void {
  const shell = document.querySelector(".stats-shell");
  if (!shell) return;
  let footer = shell.querySelector<HTMLElement>(`.${FOOTER_CLASS}`);
  if (!footer) {
    const changelog = document.createElement("hub-changelog") as HubChangelog;
    changelog.setAttribute("version", version);
    changelog.setAttribute("app-id", CHANGELOG_APP_ID);
    changelog.setAttribute("langs", TRANSLATED.join(" "));
    changelog.load = loadChangelog;
    footer = h("footer", { class: FOOTER_CLASS }, changelog);
    shell.appendChild(footer);
  }
  footer.querySelector("hub-changelog")?.setAttribute("lang", language());
}

/* The changelog of a language, as the panel loads it (the English one, or a translation). Tests read the same loader. */
export { loadChangelog, TRANSLATED };
