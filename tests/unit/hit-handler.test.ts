// @vitest-environment node
// handleHit end to end with a fake rpc: the Edge Function's request contract (status codes, CORS, what is stored).
import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { MAX_BODY_BYTES, MAX_PER_MINUTE, handleHit } from "../../supabase/functions/hit/lib";

const ORIGIN = "https://learnings.tdouillard.fr";
const ENDPOINT = "https://x/functions/v1/hit";
const HEX_64 = /^[0-9a-f]{64}$/;
const UA_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const SALT = "a".repeat(64);
// A request as tracker/s.js sends it, with overrides: a value of undefined removes that header.
function request(body: string | undefined, extra: Record<string, string | undefined> = {}, method = "POST"): Request {
  const headers = new Headers({ origin: ORIGIN, "user-agent": UA_CHROME, "x-forwarded-for": "1.2.3.4" });
  for (const [name, value] of Object.entries(extra)) {
    if (value === undefined) headers.delete(name);
    else headers.set(name, value);
  }
  return new Request(ENDPOINT, { method, headers, body });
}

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

function fakeRpc(salt: unknown = SALT) {
  return vi.fn(async (fn: string) => (fn === "daily_salt" ? salt : true));
}

describe("handleHit", () => {
  it("answers CORS preflight with 204 and the CORS headers", async () => {
    const rpc = fakeRpc();
    const res = await handleHit(request(undefined, {}, "OPTIONS"), rpc);
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("access-control-allow-methods")).toBe("POST, OPTIONS");
    expect(res.headers.get("access-control-allow-headers")).toBe("content-type");
    expect(res.headers.get("access-control-max-age")).toBe("86400");
    expect(rpc).not.toHaveBeenCalled();
  });
  it("refuses other methods with 405, still with CORS headers", async () => {
    const res = await handleHit(request(undefined, {}, "GET"), fakeRpc());
    expect(res.status).toBe(405);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });
  it("requires an Origin header", async () => {
    const rpc = fakeRpc();
    const res = await handleHit(request(payload(), { origin: undefined }), rpc);
    expect(res.status).toBe(403);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("refuses a body over the size limit with 413", async () => {
    const rpc = fakeRpc();
    const res = await handleHit(request("x".repeat(MAX_BODY_BYTES + 1)), rpc);
    expect(res.status).toBe(413);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("accepts a body exactly at the size limit as far as size goes", async () => {
    const res = await handleHit(request(" ".repeat(MAX_BODY_BYTES)), fakeRpc());
    expect(res.status).toBe(400);
  });
  it("refuses invalid JSON and invalid payloads with 400", async () => {
    const rpc = fakeRpc();
    expect((await handleHit(request("{oops"), rpc)).status).toBe(400);
    expect((await handleHit(request(payload({ s: "Bad Site" })), rpc)).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("answers bots with 204 without touching the database", async () => {
    const rpc = fakeRpc();
    const res = await handleHit(request(payload(), { "user-agent": "Googlebot/2.1" }), rpc);
    expect(res.status).toBe(204);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("stores a hit with the right arguments and answers 204", async () => {
    const rpc = fakeRpc();
    const res = await handleHit(request(payload()), rpc);
    expect(res.status).toBe(204);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc).toHaveBeenNthCalledWith(1, "daily_salt", {});
    const [fn, args] = rpc.mock.calls[1] as unknown as [string, Record<string, unknown>];
    expect(fn).toBe("record_hit");
    expect(args).toMatchObject({
      p_site: "learnings",
      p_origin: ORIGIN,
      p_path: "/learn/nl",
      p_referrer: "news.example.org",
      p_browser: "Chrome",
      p_os: "Windows",
      p_device: "desktop",
      p_lang: "fr-FR",
      p_tz: "Europe/Paris",
      max_per_minute: MAX_PER_MINUTE,
    });
    expect(args.p_visitor).toMatch(HEX_64);
  });
  it("hashes the visitor from the salt, IP, user agent and site, never the raw IP", async () => {
    const rpc = fakeRpc();
    await handleHit(request(payload()), rpc);
    const [, args] = rpc.mock.calls[1] as unknown as [string, Record<string, unknown>];
    const expected = createHash("sha256").update(`${SALT}|1.2.3.4|${UA_CHROME}|learnings`).digest("hex");
    expect(args.p_visitor).toBe(expected);
    expect(JSON.stringify(args)).not.toContain("1.2.3.4");
  });
  it("sends an empty referrer for an internal visit", async () => {
    const rpc = fakeRpc();
    await handleHit(request(payload({ r: `${ORIGIN}/other` })), rpc);
    const [, args] = rpc.mock.calls[1] as unknown as [string, Record<string, unknown>];
    expect(args.p_referrer).toBe("");
  });
  it("answers 204 when the database refuses the hit (unknown site or origin)", async () => {
    const rpc = vi.fn(async (fn: string) => (fn === "daily_salt" ? SALT : false));
    const res = await handleHit(request(payload()), rpc);
    expect(res.status).toBe(204);
  });
  it("answers 500 when the rpc throws, with the CORS headers, logging a fixed message only", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const rpc = vi.fn(async (): Promise<unknown> => {
      throw new Error("boom 1.2.3.4");
    });
    const res = await handleHit(request(payload()), rpc);
    expect(res.status).toBe(500);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(log).toHaveBeenCalledWith("hit: storing the page view failed");
    log.mockRestore();
  });
  it("answers 500 when the salt is not a string", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await handleHit(request(payload()), fakeRpc(null));
    expect(res.status).toBe(500);
    log.mockRestore();
  });
});
