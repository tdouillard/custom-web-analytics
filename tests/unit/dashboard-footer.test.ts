import { afterEach, describe, expect, it } from "vitest";
import { version } from "../../package.json";
import { setupFooter } from "../../src/footer";
import { setLanguage } from "../../src/i18n";

afterEach(() => {
  setLanguage("en");
  document.body.innerHTML = "";
});

describe("version footer", () => {
  it("shows the version of package.json under the page", () => {
    document.body.innerHTML = '<div class="stats-shell"><main id="app"></main></div>';
    setupFooter();
    const footer = document.querySelector(".stats-footer");
    expect(footer?.textContent).toBe(`Version ${version}`);
    expect(footer?.parentElement?.classList.contains("stats-shell")).toBe(true);
  });

  it("is translated, and created only once", () => {
    document.body.innerHTML = '<div class="stats-shell"></div>';
    setLanguage("fr");
    setupFooter();
    setupFooter();
    const footers = document.querySelectorAll(".stats-footer");
    expect(footers).toHaveLength(1);
    expect(footers[0]?.textContent).toBe(`Version ${version}`);
  });

  it("does nothing when the shell is missing", () => {
    setupFooter();
    expect(document.querySelector(".stats-footer")).toBeNull();
  });
});
