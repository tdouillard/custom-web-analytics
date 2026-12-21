// @vitest-environment node
// Each case runs tracker/s.js in its own jsdom window: the snippet wraps history.pushState for good, so sharing one
// window between tests would stack wrappers and count hits twice. jsdom is loaded through createRequire because the
// package ships without type declarations (tsc strict would reject a plain import).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";

interface Win {
  document: Document;
  navigator: Navigator;
  history: History;
  localStorage: Storage;
  screen: Screen;
  FileReader: typeof FileReader;
  fetch?: (url: string, init: FetchInit) => Promise<unknown>;
  statsTrack?: (path?: string) => void;
  eval(source: string): unknown;
  addEventListener(type: string, listener: () => void, options?: { once: boolean }): void;
}
interface JSDOMInstance {
  window: Win;
}
interface JSDOMConstructor {
  new (html: string, options: { url: string; runScripts: "outside-only"; referrer?: string }): JSDOMInstance;
}
interface FetchInit {
  method: string;
  body: string;
  keepalive: boolean;
  headers: Record<string, string>;
}
type BeaconMode = "ok" | "missing" | "throws";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as { JSDOM: JSDOMConstructor };
const SOURCE = readFileSync(new URL("../../tracker/s.js", import.meta.url), "utf8");
const ENDPOINT = "https://e.example/hit";
const PAGE = "https://learnings.tdouillard.fr/";

interface LoadOptions {
  url?: string;
  referrer?: string;
  site?: string | null;
  endpoint?: string;
  nav?: Record<string, unknown>;
  beacon?: BeaconMode;
}

// Builds a window, sets the navigator and the <script data-site> the snippet reads, then runs the snippet in it.
function load(options: LoadOptions = {}) {
  const { url = PAGE, referrer, site = "learnings", endpoint = ENDPOINT, nav = {}, beacon: mode = "ok" } = options;
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url,
    runScripts: "outside-only",
    ...(referrer ? { referrer } : {}),
  });
  const win = dom.window;

  const beacon = vi.fn((_url: string, _body: Blob): boolean => {
    if (mode === "throws") throw new Error("beacon failed");
    return true;
  });
  const fetchMock = vi.fn(async (_url: string, _init: FetchInit) => ({ ok: true }));
  Object.defineProperty(win.navigator, "sendBeacon", {
    value: mode === "missing" ? undefined : beacon,
    configurable: true,
  });
  for (const [name, value] of Object.entries(nav)) {
    Object.defineProperty(win.navigator, name, { value, configurable: true });
  }
  win.fetch = fetchMock;

  const script = win.document.createElement("script");
  if (site !== null) script.setAttribute("data-site", site);
  Object.defineProperty(win.document, "currentScript", { value: script, configurable: true });

  win.eval(SOURCE.replace("__STATS_ENDPOINT__", endpoint));
  return { win, beacon, fetchMock };
}

function textOf(win: Win, blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new win.FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

// The JSON bodies of every beacon sent so far, in order.
function sentPayloads(win: Win, beacon: ReturnType<typeof load>["beacon"]) {
  return Promise.all(
    beacon.mock.calls.map(async ([, blob]) => JSON.parse(await textOf(win, blob)) as Record<string, unknown>),
  );
}

describe("tracker/s.js", () => {
  it("sends one hit on load with the page payload", async () => {
    const { win, beacon } = load({
      url: "https://learnings.tdouillard.fr/learn/nl?x=1",
      referrer: "https://news.example.org/",
    });
    expect(beacon).toHaveBeenCalledTimes(1);
    const [url, blob] = beacon.mock.calls[0];
    expect(url).toBe(ENDPOINT);
    expect(blob.type).toBe("text/plain");
    expect(JSON.parse(await textOf(win, blob))).toEqual({
      s: "learnings",
      p: "/learn/nl",
      r: "https://news.example.org/",
      l: win.navigator.language,
      z: Intl.DateTimeFormat().resolvedOptions().timeZone,
      w: win.screen.width,
    });
  });

  it("sends another hit when pushState moves to a new path", async () => {
    const { win, beacon } = load();
    win.history.pushState({}, "", "/other");
    expect(beacon).toHaveBeenCalledTimes(2);
    const payloads = await sentPayloads(win, beacon);
    expect(payloads[1].p).toBe("/other");
  });

  it("sends a hit when replaceState moves to a new path", () => {
    const { win, beacon } = load();
    win.history.replaceState({}, "", "/moved");
    expect(beacon).toHaveBeenCalledTimes(2);
  });

  it("does not send again when the path stays the same", () => {
    const { win, beacon } = load();
    win.history.pushState({}, "", "/");
    win.history.replaceState({}, "", "/");
    win.history.pushState({}, "", "/?tab=2");
    expect(beacon).toHaveBeenCalledTimes(1);
  });

  it("sends a hit on back navigation (popstate)", async () => {
    const { win, beacon } = load();
    win.history.pushState({}, "", "/deep");
    await new Promise<void>((resolve) => {
      win.addEventListener("popstate", () => resolve(), { once: true });
      win.history.back();
    });
    expect(beacon).toHaveBeenCalledTimes(3);
    const payloads = await sentPayloads(win, beacon);
    expect(payloads[2].p).toBe("/");
  });

  it("sends nothing when Do Not Track is on", () => {
    expect(load({ nav: { doNotTrack: "1" } }).beacon).not.toHaveBeenCalled();
  });

  it("sends nothing when Global Privacy Control is on", () => {
    expect(load({ nav: { globalPrivacyControl: true } }).beacon).not.toHaveBeenCalled();
  });

  it("sends nothing for automated browsers", () => {
    expect(load({ nav: { webdriver: true } }).beacon).not.toHaveBeenCalled();
  });

  it("sends nothing on localhost or 127.0.0.1", () => {
    expect(load({ url: "http://localhost:5173/" }).beacon).not.toHaveBeenCalled();
    expect(load({ url: "http://127.0.0.1:5173/" }).beacon).not.toHaveBeenCalled();
  });

  it("sends nothing without a data-site attribute", () => {
    expect(load({ site: null }).beacon).not.toHaveBeenCalled();
  });

  it.each([
    ["the placeholder is still there", "__STATS_ENDPOINT__"],
    ["the endpoint is empty", ""],
  ])("sends nothing when %s", (_label, endpoint) => {
    expect(load({ endpoint }).beacon).not.toHaveBeenCalled();
  });

  it("stores nothing in the browser: no cookie, no localStorage", () => {
    const { win } = load();
    win.history.pushState({}, "", "/next");
    expect(win.document.cookie).toBe("");
    expect(win.localStorage.length).toBe(0);
  });

  it("falls back to fetch with a text/plain POST when sendBeacon is missing", () => {
    const { fetchMock } = load({ beacon: "missing" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(ENDPOINT);
    expect(init.method).toBe("POST");
    expect(init.keepalive).toBe(true);
    expect(init.headers["Content-Type"]).toBe("text/plain");
    expect(JSON.parse(init.body)).toMatchObject({ s: "learnings", p: "/" });
  });

  it("never throws into the page when the beacon fails", () => {
    expect(() => load({ beacon: "throws" })).not.toThrow();
  });

  it("exposes statsTrack for manual hits with a custom path", () => {
    const { win, beacon } = load();
    win.statsTrack?.("/manual");
    expect(beacon).toHaveBeenCalledTimes(2);
  });
});
