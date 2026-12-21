// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadEnvFile, parseEnv, requireEnv } from "../../scripts/env.js";
import { maskRef } from "../../scripts/supabase-api.js";
import { sitesFromHubRegistry, sitesFromRegistry, sitesSql, sqlString } from "../../scripts/sites-sync.js";

describe("parseEnv", () => {
  it("reads KEY=VALUE pairs and skips blank lines and comments", () => {
    const text = "# public values\n\nSTATS_OAUTH_CLIENT_ID=abc-123\n  HUB_URL = https://hub.example/  \n";
    expect(parseEnv(text)).toEqual({ STATS_OAUTH_CLIENT_ID: "abc-123", HUB_URL: "https://hub.example/" });
  });

  it("strips one pair of matching quotes and keeps '=' inside the value", () => {
    const text = 'A="quoted value"\nB=\'single\'\nC=key=with=equals\nD="unbalanced\n';
    expect(parseEnv(text)).toEqual({ A: "quoted value", B: "single", C: "key=with=equals", D: '"unbalanced' });
  });

  it("handles Windows line endings and ignores lines that are not valid keys", () => {
    const text = "ONE=1\r\n9BAD=2\r\nno-equals-sign\r\n=empty-key\r\nTWO=2\r\n";
    expect(parseEnv(text)).toEqual({ ONE: "1", TWO: "2" });
  });
});

describe("loadEnvFile and requireEnv", () => {
  let dir: string;
  const names = ["STATS_TEST_KEEP", "STATS_TEST_NEW", "STATS_TEST_MISSING"];

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "stats-env-"));
    process.env.STATS_TEST_KEEP = "already-set";
    delete process.env.STATS_TEST_NEW;
  });

  afterEach(() => {
    for (const name of names) delete process.env[name];
    rmSync(dir, { recursive: true, force: true });
  });

  it("sets names that are missing and never overrides names already in process.env", () => {
    const file = path.join(dir, ".env.test");
    writeFileSync(file, "STATS_TEST_KEEP=from-file\nSTATS_TEST_NEW=from-file\n");
    loadEnvFile(file);
    expect(process.env.STATS_TEST_KEEP).toBe("already-set");
    expect(process.env.STATS_TEST_NEW).toBe("from-file");
  });

  it("treats a missing file as empty", () => {
    expect(loadEnvFile(path.join(dir, "absent.env"))).toEqual({});
  });

  it("throws listing every missing or empty name", () => {
    process.env.STATS_TEST_KEEP = "";
    expect(() => requireEnv(["STATS_TEST_KEEP", "STATS_TEST_MISSING"])).toThrowError(
      "Missing environment variables: STATS_TEST_KEEP, STATS_TEST_MISSING",
    );
  });

  it("passes when every name is set", () => {
    expect(() => requireEnv(["STATS_TEST_KEEP"])).not.toThrow();
  });
});

describe("sitesFromRegistry", () => {
  const registry = {
    baseDomain: "example.test",
    apps: [
      { id: "platform", name: "Platform", oauth: {} },
      { id: "hub", name: "Hub", hub: {} },
      { id: "stats", name: "Stats", oauth: {} },
      { id: "alpha", name: "Alpha", oauth: {}, hub: { name: { en: "Alpha Hub" } } },
      { id: "beta", name: "Beta", hub: {} },
      { id: "gamma", name: "Gamma", domain: "gamma.example.org", oauth: {} },
      { id: "delta", name: "Delta" },
    ],
  };

  it("keeps the hub and apps with an oauth or hub block, builds production origins, skips platform and stats", () => {
    expect(sitesFromRegistry(registry)).toEqual([
      { id: "hub", name: "Hub", origins: ["https://hub.example.test"] },
      { id: "alpha", name: "Alpha", origins: ["https://alpha.example.test"] },
      { id: "beta", name: "Beta", origins: ["https://beta.example.test"] },
      { id: "gamma", name: "Gamma", origins: ["https://gamma.example.org"] },
    ]);
  });

  it("rejects a registry without an apps array", () => {
    expect(() => sitesFromRegistry({ baseDomain: "example.test" })).toThrowError("apps.json has no apps array");
  });
});

describe("sitesFromHubRegistry", () => {
  it("keeps projects with an https url, using its origin and English name", () => {
    const hubRegistry = {
      projects: [
        { id: "tetris", name: { en: "Tetris" }, url: "https://owner.github.io/tetris-js/" },
        { id: "plain", name: "Plain", url: "https://plain.example.test/play" },
        { id: "nourl", name: { en: "No URL" } },
        { id: "insecure", name: "Insecure", url: "http://insecure.example.test/" },
      ],
    };
    expect(sitesFromHubRegistry(hubRegistry)).toEqual([
      { id: "tetris", name: "Tetris", origins: ["https://owner.github.io"] },
      { id: "plain", name: "Plain", origins: ["https://plain.example.test"] },
    ]);
  });

  it("returns nothing without a projects array", () => {
    expect(sitesFromHubRegistry({})).toEqual([]);
  });
});

describe("sitesSql", () => {
  it("returns an empty string when there is nothing to sync", () => {
    expect(sitesSql([])).toBe("");
  });

  it("builds an idempotent upsert that merges origins and never removes them", () => {
    const sql = sitesSql([{ id: "alpha", name: "Alpha", origins: ["https://alpha.example.test"] }]);
    expect(sql).toContain("insert into stats.sites (id, name, origins) values");
    expect(sql).toContain("('alpha', 'Alpha', array['https://alpha.example.test']::text[])");
    expect(sql).toContain("on conflict (id) do update set name = excluded.name,");
    expect(sql).toContain("origins = (select array(select distinct unnest(stats.sites.origins || excluded.origins)));");
  });

  it("doubles single quotes in names so they cannot end the literal", () => {
    const sql = sitesSql([{ id: "alpha", name: "O'Brien'); drop table x; --", origins: ["https://a.test"] }]);
    expect(sql).toContain("'O''Brien''); drop table x; --'");
  });

  it("escapes values with sqlString", () => {
    expect(sqlString("it's")).toBe("'it''s'");
    expect(sqlString("")).toBe("''");
  });
});

describe("maskRef", () => {
  it("keeps the first four characters only", () => {
    expect(maskRef("abcdefghijkl")).toBe("abcd****");
  });

  it("says when the ref is not set", () => {
    expect(maskRef(undefined)).toBe("<not set>");
  });
});
