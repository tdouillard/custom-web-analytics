// @vitest-environment node
// Node environment: Request/Response and crypto.subtle are the real Web APIs here, as in the Edge runtime.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  PATH_MAX,
  REFERRER_MAX,
  clientIp,
  cleanPath,
  deviceOf,
  isBot,
  parsePayload,
  parseUserAgent,
  referrerHost,
  visitorHash,
} from "../../supabase/functions/hit/lib";

const ORIGIN = "https://learnings.tdouillard.fr";
const UA_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const UA_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const UA_ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const UA_IPAD =
  "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/604.1";
const HEX_64 = /^[0-9a-f]{64}$/;

// A valid tracker body; `over` replaces single fields.
function payload(over: Record<string, unknown> = {}): string {
  return JSON.stringify({
    s: "learnings",
    p: "/learn/nl?x=1",
    r: "https://news.example.org/post?id=1",
    l: "fr-FR",
    z: "Europe/Paris",
    w: 1440,
    ...over,
  });
}

describe("isBot", () => {
  it("treats an empty user agent as a bot", () => {
    expect(isBot("")).toBe(true);
  });
  it("matches crawlers and command-line tools", () => {
    expect(isBot("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("curl/8.4.0")).toBe(true);
    expect(isBot("Mozilla/5.0 HeadlessChrome/131.0")).toBe(true);
    expect(isBot("python-requests/2.31")).toBe(true);
  });
  it("lets ordinary browsers through", () => {
    expect(isBot(UA_CHROME)).toBe(false);
    expect(isBot(UA_IPHONE)).toBe(false);
  });
});

describe("parseUserAgent", () => {
  it.each([
    ["Chrome on Windows", UA_CHROME, "Chrome", "Windows"],
    ["Edge on Windows", `${UA_CHROME} Edg/131.0.0.0`, "Edge", "Windows"],
    ["Opera on Windows", `${UA_CHROME} OPR/116.0.0.0`, "Opera", "Windows"],
    [
      "Samsung Internet on Android",
      "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0 Mobile Safari/537.36",
      "Samsung Internet",
      "Android",
    ],
    ["Firefox on Linux", "Mozilla/5.0 (X11; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0", "Firefox", "Linux"],
    ["Safari on iPhone", UA_IPHONE, "Safari", "iOS"],
    [
      "Safari on macOS",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      "Safari",
      "macOS",
    ],
    ["Chrome on Android", UA_ANDROID, "Chrome", "Android"],
    [
      "Chrome on ChromeOS",
      "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Chrome",
      "ChromeOS",
    ],
    ["unknown agent", "Foo/1.0", "Other", "Other"],
  ])("%s", (_label, ua, browser, os) => {
    expect(parseUserAgent(ua)).toEqual({ browser, os });
  });
});

describe("deviceOf", () => {
  it("reads the keyword first: iPad and tablets are tablets, mobile agents are phones", () => {
    expect(deviceOf(UA_IPAD, 1400)).toBe("tablet");
    expect(deviceOf(UA_IPHONE, 1400)).toBe("phone");
    expect(deviceOf(UA_ANDROID, undefined)).toBe("phone");
  });
  it("falls back to the width thresholds, inclusive at each edge", () => {
    expect(deviceOf(UA_CHROME, 320)).toBe("phone");
    expect(deviceOf(UA_CHROME, 767)).toBe("phone");
    expect(deviceOf(UA_CHROME, 768)).toBe("tablet");
    expect(deviceOf(UA_CHROME, 1199)).toBe("tablet");
    expect(deviceOf(UA_CHROME, 1200)).toBe("desktop");
  });
  it("is desktop when there is no width and no hint", () => {
    expect(deviceOf(UA_CHROME, undefined)).toBe("desktop");
    expect(deviceOf("", undefined)).toBe("desktop");
  });
});

describe("cleanPath", () => {
  it("drops the query string and the fragment", () => {
    expect(cleanPath("/a/b?x=1#h")).toBe("/a/b");
    expect(cleanPath("/x#frag")).toBe("/x");
    expect(cleanPath("/?q=1")).toBe("/");
  });
  it("keeps paths that already are clean", () => {
    expect(cleanPath("/learn/nl")).toBe("/learn/nl");
  });
  it("falls back to / for anything that is not a path", () => {
    expect(cleanPath("no-slash")).toBe("/");
    expect(cleanPath("?q")).toBe("/");
    expect(cleanPath("")).toBe("/");
    expect(cleanPath(42)).toBe("/");
    expect(cleanPath(undefined)).toBe("/");
  });
  it("caps the length", () => {
    expect(cleanPath(`/${"a".repeat(400)}`)).toHaveLength(PATH_MAX);
  });
});

describe("referrerHost", () => {
  it("returns the host without a leading www.", () => {
    expect(referrerHost("https://www.news.example.org/a?b=1", ORIGIN)).toBe("news.example.org");
  });
  it("returns nothing for an internal visit, with or without www.", () => {
    expect(referrerHost("https://learnings.tdouillard.fr/x", ORIGIN)).toBe("");
    expect(referrerHost("https://www.learnings.tdouillard.fr/", ORIGIN)).toBe("");
  });
  it("returns nothing for empty, invalid or non-string referrers", () => {
    expect(referrerHost("", ORIGIN)).toBe("");
    expect(referrerHost("not a url", ORIGIN)).toBe("");
    expect(referrerHost(5, ORIGIN)).toBe("");
    expect(referrerHost(undefined, ORIGIN)).toBe("");
  });
  it("caps the length", () => {
    const long = `https://${"a".repeat(REFERRER_MAX)}.example.org/`;
    expect(referrerHost(long, ORIGIN)).toHaveLength(REFERRER_MAX);
  });
});

describe("parsePayload", () => {
  it("parses a valid body", () => {
    expect(parsePayload(payload())).toEqual({
      site: "learnings",
      path: "/learn/nl",
      referrer: "https://news.example.org/post?id=1",
      lang: "fr-FR",
      tz: "Europe/Paris",
      width: 1440,
    });
  });
  it("defaults the optional fields", () => {
    expect(parsePayload(JSON.stringify({ s: "learnings" }))).toEqual({
      site: "learnings",
      path: "/",
      referrer: "",
      lang: "",
      tz: "",
      width: undefined,
    });
  });
  it.each([
    ["site with a space", { s: "Bad Site" }],
    ["site that is empty", { s: "" }],
    ["site that is not a string", { s: 7 }],
    ["site longer than 40 characters", { s: "a".repeat(41) }],
  ])("refuses %s", (_label, over) => {
    expect(parsePayload(JSON.stringify(over))).toBeNull();
  });
  it("refuses bodies that are not a JSON object", () => {
    expect(parsePayload("{not json")).toBeNull();
    expect(parsePayload("[1,2]")).toBeNull();
    expect(parsePayload("null")).toBeNull();
    expect(parsePayload('"text"')).toBeNull();
  });
  it("trims and caps lang and tz", () => {
    const parsed = parsePayload(payload({ l: "  en-GB-extra-long  ", z: `  ${"z".repeat(60)}  ` }));
    expect(parsed?.lang).toBe("en-GB-extr");
    expect(parsed?.tz).toHaveLength(50);
  });
  it("keeps only finite positive widths", () => {
    expect(parsePayload(payload({ w: 0 }))?.width).toBeUndefined();
    expect(parsePayload(payload({ w: -5 }))?.width).toBeUndefined();
    expect(parsePayload(payload({ w: "100" }))?.width).toBeUndefined();
    expect(parsePayload(payload({ w: 1280.5 }))?.width).toBe(1280.5);
  });
  it("cleans the path and drops non-string referrers", () => {
    const parsed = parsePayload(payload({ p: "/a?b=c", r: 12 }));
    expect(parsed?.path).toBe("/a");
    expect(parsed?.referrer).toBe("");
  });
});

describe("clientIp", () => {
  it("takes the first hop of x-forwarded-for", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
  });
  it("falls back to cf-connecting-ip, then x-real-ip, then nothing", () => {
    expect(clientIp(new Headers({ "cf-connecting-ip": "5.6.7.8", "x-real-ip": "9.9.9.9" }))).toBe("5.6.7.8");
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6", "cf-connecting-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(clientIp(new Headers({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9");
    expect(clientIp(new Headers())).toBe("");
  });
  it("skips an empty x-forwarded-for", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "", "cf-connecting-ip": "5.6.7.8" }))).toBe("5.6.7.8");
  });
});

describe("visitorHash", () => {
  it("is the lowercase sha256 of salt|ip|ua|site", async () => {
    const expected = createHash("sha256").update("salt|1.2.3.4|UA|learnings").digest("hex");
    await expect(visitorHash("salt", "1.2.3.4", "UA", "learnings")).resolves.toBe(expected);
  });
  it("is 64 hex characters and changes with the salt", async () => {
    const today = await visitorHash("day-1", "1.2.3.4", UA_CHROME, "learnings");
    const tomorrow = await visitorHash("day-2", "1.2.3.4", UA_CHROME, "learnings");
    expect(today).toMatch(HEX_64);
    expect(tomorrow).not.toBe(today);
  });
});
