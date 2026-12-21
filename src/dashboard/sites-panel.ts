/* The admin's Sites card: list, add or update a site, delete one, and the snippet of the selected site. */
import { SITE_ID_MAX, SITE_NAME_MAX } from "../config";
import { h } from "../dom";
import { t } from "../i18n";
import { deleteSite, saveSite, type DataClient, type Site } from "./api";
import { errorText } from "./states";
import { checkSite, snippetFor, type SiteProblem } from "./sites";

export interface SitesPanel {
  el: HTMLElement;
  update(sites: readonly Site[], selected: string): void;
}

function problemText(problem: SiteProblem): string {
  switch (problem.field) {
    case "id":
      return t("sites.problem.id", { max: SITE_ID_MAX });
    case "name":
      return t("sites.problem.name", { max: SITE_NAME_MAX });
    case "origins":
      return problem.invalid.length > 0
        ? t("sites.problem.originsInvalid", { list: problem.invalid.join(", ") })
        : t("sites.problem.originsEmpty");
  }
}

function field(label: string, input: HTMLElement): HTMLElement {
  return h("label", { class: "stats-field" }, h("span", { class: "pb-card__meta" }, label), input);
}

/* `onChanged` runs after a save or a delete, so the dashboard reloads the site list. */
export function sitesPanel(client: DataClient, onChanged: () => void): SitesPanel {
  const status = h("p", { class: "stats-status", role: "status" });
  const list = h("ul", { class: "pb-list stats-site-list" });
  const snippetCode = h("code", {});
  const snippet = h("pre", { class: "stats-snippet" }, snippetCode);
  const snippetTitle = h("p", { class: "pb-card__meta" });
  const snippetBlock = h(
    "div",
    { class: "stats-snippet-block" },
    snippetTitle,
    snippet,
    h("p", { class: "pb-card__meta" }, t("sites.snippetNote")),
  );
  const idInput = h("input", {
    class: "pb-input",
    name: "id",
    autocomplete: "off",
    spellcheck: false,
    maxlength: SITE_ID_MAX,
  });
  const nameInput = h("input", { class: "pb-input", name: "name", maxlength: SITE_NAME_MAX });
  const originsInput = h("input", {
    class: "pb-input",
    name: "origins",
    autocomplete: "off",
    placeholder: t("sites.originsHint"),
  });
  let selected = "";

  const report = (text: string): void => {
    status.textContent = text;
  };

  async function save(): Promise<void> {
    const check = checkSite({ id: idInput.value, name: nameInput.value, origins: originsInput.value });
    if (!check.site) {
      report(check.problems.map(problemText).join(" "));
      return;
    }
    try {
      await saveSite(client, check.site);
      report(t("sites.saved"));
      onChanged();
    } catch (error) {
      report(t("error.action", { message: errorText(error) }));
    }
  }

  async function remove(id: string): Promise<void> {
    if (!window.confirm(t("sites.deleteConfirm", { id }))) return;
    try {
      await deleteSite(client, id);
      report(t("sites.deleted"));
      onChanged();
    } catch (error) {
      report(t("error.action", { message: errorText(error) }));
    }
  }

  function edit(site: Site): void {
    idInput.value = site.id;
    nameInput.value = site.name;
    originsInput.value = site.origins.join(", ");
    report("");
  }

  const form = h(
    "form",
    {
      class: "stats-form",
      novalidate: true,
      onsubmit: (event: Event) => {
        event.preventDefault();
        void save();
      },
    },
    field(t("sites.id"), idInput),
    field(t("sites.name"), nameInput),
    field(t("sites.origins"), originsInput),
    h(
      "div",
      { class: "pb-btn-row" },
      h("button", { class: "pb-btn pb-btn--primary", type: "submit" }, t("sites.save")),
    ),
    status,
  );

  return {
    el: h(
      "section",
      { class: "pb-card stats-sites" },
      h("div", { class: "pb-card__head" }, h("h2", { class: "pb-card__title" }, t("sites.title"))),
      list,
      form,
      snippetBlock,
    ),
    update(sites, current) {
      selected = current;
      list.replaceChildren(
        ...(sites.length > 0
          ? sites.map((s) =>
              h(
                "li",
                { class: "stats-site-row" },
                h(
                  "div",
                  { class: "stats-site-row__text" },
                  h("strong", {}, s.name || s.id),
                  h("span", { class: "pb-card__meta" }, `${s.id} · ${s.origins.join(", ")}`),
                ),
                h(
                  "div",
                  { class: "pb-btn-row" },
                  h(
                    "button",
                    { class: "pb-btn pb-btn--ghost", type: "button", onclick: () => edit(s) },
                    t("sites.edit"),
                  ),
                  h(
                    "button",
                    { class: "pb-btn pb-btn--danger", type: "button", onclick: () => void remove(s.id) },
                    t("sites.delete"),
                  ),
                ),
              ),
            )
          : [h("li", { class: "pb-card__empty" }, t("sites.none"))]),
      );
      snippetBlock.hidden = selected === "";
      snippetTitle.textContent = t("sites.snippet", { id: selected });
      snippetCode.textContent = selected === "" ? "" : snippetFor(selected);
    },
  };
}
