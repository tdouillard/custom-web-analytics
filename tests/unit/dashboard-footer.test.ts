import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineHubElements } from "hub/kit";
import changelog from "../../CHANGELOG.md?raw";
import { version } from "../../package.json";
import { setupFooter } from "../../src/footer";
import { setLanguage } from "../../src/i18n";

/* The newest entry of the real changelog: the first "## x.y.z - date" heading. */
const topVersion = /^## (\d+\.\d+\.\d+) - /m.exec(changelog)?.[1];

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
