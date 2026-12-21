/*
 * Pure logic of the `hit` Edge Function: parsing, validation, privacy helpers and the request handler.
 * Web APIs only (Request, Response, Headers, crypto.subtle, TextEncoder), no Deno or Node APIs, so the same code runs
 * in Supabase's Deno runtime and under Vitest. The database access is injected as `rpc`, so tests can fake it.
 */

// Limits. Hits are small by design: a page view is a few hundred bytes.
export const MAX_BODY_BYTES = 2048;
export const MAX_PER_MINUTE = 30;
export const PATH_MAX = 300;
export const REFERRER_MAX = 200;
export const PHONE_MAX_WIDTH = 767;
export const TABLET_MAX_WIDTH = 1199;

const LANG_MAX = 10;
const TZ_MAX = 50;
const CORS_MAX_AGE = 86400;
const HEX_RADIX = 16;
const HEX_WIDTH = 2;
const SITE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,39}$/;
// Crawlers, link previewers and command-line tools: counted as nothing, not even stored as a refusal.
const BOT_PATTERN = /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|axios|node-fetch|go-http/i;

export type Rpc = (fn: string, args: Record<string, unknown>) => Promise<unknown>;

export interface Payload {
  site: string;
  path: string;
  referrer: string;
  lang: string;
  tz: string;
  width?: number;
}

// An empty user agent is treated as a bot: real browsers always send one.
export function isBot(ua: string): boolean {
  return ua === "" || BOT_PATTERN.test(ua);
}

// Order matters: Edge, Opera and Samsung Internet all also say "Chrome", and Chrome also says "Safari".
export function parseUserAgent(ua: string): { browser: string; os: string } {
  let browser = "Other";
  if (/Edg\//.test(ua)) browser = "Edge";
  else if (/OPR\//.test(ua)) browser = "Opera";
  else if (/SamsungBrowser\//.test(ua)) browser = "Samsung Internet";
  else if (/Firefox\//.test(ua)) browser = "Firefox";
  else if (/Chrome\/|Chromium\/|CriOS\//.test(ua)) browser = "Chrome";
  else if (/Safari\//.test(ua)) browser = "Safari";

  // iOS before macOS (iPhone user agents also say "like Mac OS X"); Android before Linux; ChromeOS before Linux.
  let os = "Other";
  if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Android/.test(ua)) os = "Android";
  else if (/CrOS/.test(ua)) os = "ChromeOS";
  else if (/Windows/.test(ua)) os = "Windows";
  else if (/Macintosh|Mac OS X/.test(ua)) os = "macOS";
  else if (/Linux|X11/.test(ua)) os = "Linux";

  return { browser, os };
}

// A tablet or phone keyword in the user agent wins; otherwise the viewport width decides. Without a width, desktop.
export function deviceOf(ua: string, width: number | undefined): "phone" | "tablet" | "desktop" | "" {
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod/.test(ua)) return "phone";
  if (width === undefined) return "desktop";
  if (width <= PHONE_MAX_WIDTH) return "phone";
  if (width <= TABLET_MAX_WIDTH) return "tablet";
  return "desktop";
}

// Keeps only the path: no query string (it can hold personal data) and no fragment. Anything else becomes "/".
export function cleanPath(p: unknown): string {
  if (typeof p !== "string" || !p.startsWith("/")) return "/";
  return p.split(/[?#]/)[0].slice(0, PATH_MAX);
}

// Host of the referrer, so the dashboard shows "news.example.org" and not full URLs. Visits from the site itself
// (same host as `origin`) are internal navigation, not referrals, so they return "".
export function referrerHost(r: unknown, origin: string): string {
  if (typeof r !== "string" || r === "") return "";
  const host = hostOf(r);
  if (host === "" || host === hostOf(origin)) return "";
  return host.slice(0, REFERRER_MAX);
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// Validates the JSON body sent by tracker/s.js. Returns null for anything malformed, so a bad body is a 400.
export function parsePayload(text: string): Payload | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  const fields = data as Record<string, unknown>;
  const site = fields.s;
  if (typeof site !== "string" || !SITE_PATTERN.test(site)) return null;
  const width = fields.w;
  return {
    site,
    path: cleanPath(fields.p),
    referrer: asText(fields.r).slice(0, REFERRER_MAX),
    lang: asText(fields.l).trim().slice(0, LANG_MAX),
    tz: asText(fields.z).trim().slice(0, TZ_MAX),
    width: typeof width === "number" && Number.isFinite(width) && width > 0 ? width : undefined,
  };
}

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

// Headers set by the proxies in front of Supabase come first: a client can write its own x-forwarded-for, but
// cf-connecting-ip and x-real-ip are overwritten on the way in. Only ever hashed, never stored.
export function clientIp(headers: Headers): string {
  const first = (headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  return headers.get("cf-connecting-ip") || headers.get("x-real-ip") || first || "";
}

// Visitor id: a hash that changes every day (the salt is daily) and per site. The IP is not stored anywhere.
export async function visitorHash(salt: string, ip: string, ua: string, site: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}|${ip}|${ua}|${site}`);
  return toHex(await crypto.subtle.digest("SHA-256", data));
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(HEX_RADIX).padStart(HEX_WIDTH, "0")).join("");
}

// CORS on every response, including refusals, so the browser can always read the status.
function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": String(CORS_MAX_AGE),
  };
}

export async function handleHit(req: Request, rpc: Rpc): Promise<Response> {
  const respond = (status: number): Response => new Response(null, { status, headers: corsHeaders() });
  if (req.method === "OPTIONS") return respond(204);
  if (req.method !== "POST") return respond(405);

  const origin = req.headers.get("origin");
  if (!origin) return respond(403);

  // Read the whole body, then check its size: the platform caps the body, and this check is what enforces ours.
  const buffer = await req.arrayBuffer();
  if (buffer.byteLength > MAX_BODY_BYTES) return respond(413);
  const payload = parsePayload(new TextDecoder().decode(buffer));
  if (!payload) return respond(400);

  // Bots are answered like a success and never reach the database.
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua)) return respond(204);

  try {
    const salt = await rpc("daily_salt", {});
    if (typeof salt !== "string") throw new Error("daily_salt returned no salt");
    const visitor = await visitorHash(salt, clientIp(req.headers), ua, payload.site);
    const { browser, os } = parseUserAgent(ua);
    // The database also refuses unknown sites and origins; both outcomes are a 204, so a caller cannot probe ids.
    await rpc("record_hit", {
      p_site: payload.site,
      p_origin: origin,
      p_path: payload.path,
      p_referrer: referrerHost(payload.referrer, origin),
      p_visitor: visitor,
      p_browser: browser,
      p_os: os,
      p_device: deviceOf(ua, payload.width),
      p_lang: payload.lang,
      p_tz: payload.tz,
      max_per_minute: MAX_PER_MINUTE,
    });
  } catch {
    // Fixed message only: the error text could echo request data, and IPs are never logged.
    console.error("hit: storing the page view failed");
    return respond(500);
  }
  return respond(204);
}
