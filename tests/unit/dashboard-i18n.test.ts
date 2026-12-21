import { afterEach, describe, expect, it } from "vitest";
import { en } from "../../src/i18n/en";
import { fr } from "../../src/i18n/fr";
import { de } from "../../src/i18n/de";
import { setLanguage, t } from "../../src/i18n";

afterEach(() => {
  setLanguage("en");
});

describe("translations", () => {
  it("fr and de have exactly the keys of en", () => {
    const keys = Object.keys(en).sort();
    expect(Object.keys(fr).sort()).toEqual(keys);
    expect(Object.keys(de).sort()).toEqual(keys);
  });

  it("no translation is empty", () => {
    for (const dict of [en, fr, de]) {
      for (const text of Object.values(dict)) expect(text.trim()).not.toBe("");
    }
  });
});

describe("t", () => {
  it("uses the current language and falls back to English on its own", () => {
    expect(t("kpi.views")).toBe("Views");
    expect(setLanguage("fr")).toBe(true);
    expect(t("kpi.views")).toBe("Pages vues");
    expect(setLanguage("fr")).toBe(false);
    setLanguage("de");
    expect(t("kpi.views")).toBe("Aufrufe");
  });

  it("replaces the named placeholders", () => {
    expect(t("chart.tooltip", { date: "21 Dec", views: 3, visitors: 2 })).toBe("21 Dec: 3 views, 2 visitors");
  });

  it("leaves a placeholder without a value as it is, for the Hub to fill in", () => {
    expect(t("gate.noAccess.text")).toContain("{app}");
  });
});
