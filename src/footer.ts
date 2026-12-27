/* The app's version, under every page. It is read from package.json: the number is never typed here. */
import { version } from "../package.json";
import { h } from "./dom";
import { t } from "./i18n";

const FOOTER_CLASS = "stats-footer";

/* Shows "Version x.y.z" at the bottom of the shell, in the current language. The line is created once; later calls only update its text. */
export function setupFooter(): void {
  const shell = document.querySelector(".stats-shell");
  if (!shell) return;
  let footer = shell.querySelector<HTMLElement>(`.${FOOTER_CLASS}`);
  if (!footer) {
    footer = h("footer", { class: `${FOOTER_CLASS} pb-note` });
    shell.appendChild(footer);
  }
  footer.textContent = t("footer.version", { version });
}
