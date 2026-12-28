import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { changelogSections, defineHubElements, parseChangelog, type ChangelogEntry, type HubLang } from "hub/kit";
import changelog from "../../CHANGELOG.md?raw";
import changelogDe from "../../CHANGELOG.de.md?raw";
import changelogFr from "../../CHANGELOG.fr.md?raw";
import { version } from "../../package.json";
import { loadChangelog, setupFooter, TRANSLATED } from "../../src/footer";
import { setLanguage } from "../../src/i18n";

/* The newest entry of the real changelog: the first "## x.y.z - date" heading. */
const topVersion = /^## (\d+\.\d+\.\d+) - /m.exec(changelog)?.[1];

/* The changelogs as the kit reads them, and the translations' texts: all read from the files, never typed here. */
const english = parseChangelog(changelog);
const translations: Record<HubLang, ChangelogEntry[]> = { en: english, fr: parseChangelog(changelogFr), de: parseChangelog(changelogDe) };
/* The "### ... Changes" headings of an entry, with the number of items under each: the shape the CI check compares. */
const shape = (entry: ChangelogEntry) =>
  entry.body.split(/^### /m).slice(1).map((part) => [part.split("\n")[0], (part.match(/^- /gm) ?? []).length]);

beforeAll(() => {
  defineHubElements();
});

afterEach(() => {
  setLanguage("en");
  localStorage.clear();
  document.body.innerHTML = "";
});

function line(): HTMLElement | null {
  return document.querySelector<HTMLElement>("hub-changelog .hub-changelog-line");
}

describe("version line", () => {
  it("shows the version of package.json under the page", () => {
    document.body.innerHTML = '<div class="stats-shell"><main id="app"></main></div>';
    setupFooter();
    expect(document.querySelector("hub-changelog")?.getAttribute("version")).toBe(version);
    expect(line()?.textContent).toContain(`Version ${version}`);
    expect(document.querySelector(".stats-footer")?.parentElement?.classList.contains("stats-shell")).toBe(true);
  });

  it("is created only once, and follows the language", () => {
    document.body.innerHTML = '<div class="stats-shell"></div>';
    setupFooter();
    setLanguage("fr");
    setupFooter();
    expect(document.querySelectorAll("hub-changelog")).toHaveLength(1);
    expect(document.querySelector("hub-changelog")?.getAttribute("lang")).toBe("fr");
    expect(line()?.textContent).toContain(`Version ${version}`);
  });

  it("does nothing when the shell is missing", () => {
    setupFooter();
    expect(document.querySelector("hub-changelog")).toBeNull();
  });

  it("opens the panel with the newest entry of the real CHANGELOG.md", async () => {
    expect(topVersion).toBeDefined();
    document.body.innerHTML = '<div class="stats-shell"></div>';
    setupFooter();
    line()?.click();
    await vi.waitFor(() => {
      const heading = document.querySelector(".hub-changelog-heading");
      expect(heading?.textContent).toContain(topVersion ?? "");
    });
    expect(document.querySelector(".hub-changelog-panel")).not.toBeNull();
    expect(document.querySelector(".hub-changelog-heading")?.textContent).toContain(topVersion ?? "");
  });
});

describe("changelog translations", () => {
  it("the line lists the translations it has: one CHANGELOG.<lang>.md file each", () => {
    document.body.innerHTML = '<div class="stats-shell"></div>';
    setupFooter();
    expect(document.querySelector("hub-changelog")?.getAttribute("langs")).toBe("fr de");
    expect(TRANSLATED).toEqual(["fr", "de"]);
  });

  it("the loader gives the English changelog for en, and the file of each translation", async () => {
    await expect(loadChangelog("en")).resolves.toBe(changelog);
    await expect(loadChangelog("fr")).resolves.toBe(changelogFr);
    await expect(loadChangelog("de")).resolves.toBe(changelogDe);
  });

  it("each translation has the same versions, dates, sections and item counts as CHANGELOG.md", () => {
    for (const lang of TRANSLATED) {
      const translated = translations[lang];
      expect(translated.map((entry) => entry.heading)).toEqual(english.map((entry) => entry.heading));
      english.forEach((entry, i) => {
        expect(shape(translated[i]), `${lang} ${entry.version}`).toEqual(shape(entry));
      });
    }
  });

  it.each(TRANSLATED)("the panel shows the top version in %s, with the translated items and lang set on each list", async (lang: HubLang) => {
    setLanguage(lang);
    document.body.innerHTML = '<div class="stats-shell"></div>';
    setupFooter();
    line()?.click();
    await vi.waitFor(() => {
      expect(document.querySelector(`.hub-changelog-items[lang="${lang}"]`)).not.toBeNull();
    });
    const lists = [...document.querySelectorAll<HTMLElement>(".hub-changelog-version")[0].querySelectorAll(".hub-changelog-items")];
    // the expected texts come from the translation's own file
    const expected = changelogSections(translations[lang][0]);
    expect(lists.map((list) => list.getAttribute("lang"))).toEqual(expected.map(() => lang));
    expect(lists.map((list) => [...list.querySelectorAll("li")].map((item) => item.textContent))).toEqual(
      expected.map((section) => section.items),
    );
  });

  it("English stays English: its lists say lang en and show the English items", async () => {
    setLanguage("en");
    document.body.innerHTML = '<div class="stats-shell"></div>';
    setupFooter();
    line()?.click();
    await vi.waitFor(() => {
      expect(document.querySelector(".hub-changelog-items")).not.toBeNull();
    });
    const lists = [...document.querySelectorAll<HTMLElement>(".hub-changelog-version")[0].querySelectorAll(".hub-changelog-items")];
    const expected = changelogSections(english[0]);
    expect(lists.map((list) => list.getAttribute("lang"))).toEqual(expected.map(() => "en"));
    expect(lists.map((list) => [...list.querySelectorAll("li")].map((item) => item.textContent))).toEqual(
      expected.map((section) => section.items),
    );
  });
});
