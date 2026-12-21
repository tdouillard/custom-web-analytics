import { describe, expect, it } from "vitest";
import { checkSite, originValid, parseOrigins, siteIdValid, snippetFor } from "../../src/dashboard/sites";

describe("siteIdValid", () => {
  it("accepts the database rule: lowercase, digits, - and _, starting with a letter or digit, up to 40 characters", () => {
    expect(siteIdValid("shop")).toBe(true);
    expect(siteIdValid("a")).toBe(true);
    expect(siteIdValid("my-site_2")).toBe(true);
    expect(siteIdValid("9lives")).toBe(true);
    expect(siteIdValid("a".repeat(40))).toBe(true);
  });

  it("refuses anything else", () => {
    expect(siteIdValid("")).toBe(false);
    expect(siteIdValid("-shop")).toBe(false);
    expect(siteIdValid("_shop")).toBe(false);
    expect(siteIdValid("Shop")).toBe(false);
    expect(siteIdValid("my site")).toBe(false);
    expect(siteIdValid("a.b")).toBe(false);
    expect(siteIdValid("a".repeat(41))).toBe(false);
  });
});

describe("originValid", () => {
  it("accepts https origins with or without the trailing slash, and with a port", () => {
    expect(originValid("https://example.com")).toBe(true);
    expect(originValid("https://example.com/")).toBe(true);
    expect(originValid("https://example.com:8443")).toBe(true);
  });

  it("refuses http, paths, queries, credentials and bare hosts", () => {
    expect(originValid("http://example.com")).toBe(false);
    expect(originValid("https://example.com/path")).toBe(false);
    expect(originValid("https://example.com?x=1")).toBe(false);
    expect(originValid("https://user@example.com")).toBe(false);
    expect(originValid("example.com")).toBe(false);
    expect(originValid("https://")).toBe(false);
  });
});

describe("parseOrigins", () => {
  it("splits on commas and spaces, normalises, removes duplicates and keeps the invalid ones", () => {
    expect(parseOrigins("https://a.com, https://b.com  https://a.com/ http://bad.com")).toEqual({
      origins: ["https://a.com", "https://b.com"],
      invalid: ["http://bad.com"],
    });
  });

  it("returns nothing for an empty field", () => {
    expect(parseOrigins(" , ")).toEqual({ origins: [], invalid: [] });
  });
});

describe("checkSite", () => {
  it("returns the record, trimmed, when every field is valid", () => {
    expect(checkSite({ id: " shop ", name: " Shop ", origins: "https://shop.example" })).toEqual({
      site: { id: "shop", name: "Shop", origins: ["https://shop.example"] },
      problems: [],
    });
  });

  it("reports each field that is wrong", () => {
    const result = checkSite({ id: "Shop", name: "", origins: "" });
    expect(result.site).toBeNull();
    expect(result.problems).toEqual([{ field: "id" }, { field: "name" }, { field: "origins", invalid: [] }]);
  });

  it("lists the invalid origins", () => {
    const result = checkSite({ id: "shop", name: "Shop", origins: "https://ok.example http://no.example" });
    expect(result.site).toBeNull();
    expect(result.problems).toEqual([{ field: "origins", invalid: ["http://no.example"] }]);
  });
});

describe("snippetFor", () => {
  it("is the tracker tag with the site id", () => {
    expect(snippetFor("shop")).toBe('<script src="https://stats.tdouillard.fr/s.js" data-site="shop" defer></script>');
  });
});
