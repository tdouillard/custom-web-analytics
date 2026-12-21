import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { hubAssets } from "./hubAssets";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_HUB_URL = "https://hub.tdouillard.fr/";
/* Name of the Supabase Edge Function that receives the hits (supabase/functions/<name>). */
const HIT_FUNCTION = "hit";

/* Serves and emits /s.js, the tracker the other apps load, with the hit endpoint filled in. */
function trackerScript(endpoint: string): Plugin {
  const source = () => readFileSync(path.join(ROOT, "tracker/s.js"), "utf8").replace("__STATS_ENDPOINT__", endpoint);
  return {
    name: "tracker-script",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url ?? "").split("?")[0] !== "/s.js") return next();
        res.setHeader("Content-Type", "text/javascript");
        res.end(source());
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "s.js", source: source() });
    },
  };
}

// Served at the root of its custom domain (stats.tdouillard.fr).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ROOT, ["STATS_", "HUB_", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]);
  const values = {
    supabaseUrl: env.SUPABASE_URL ?? "",
    supabaseKey: env.SUPABASE_PUBLISHABLE_KEY ?? "",
    oauthClientId: env.STATS_OAUTH_CLIENT_ID ?? "",
    hubUrl: env.HUB_URL || DEFAULT_HUB_URL,
  };
  const endpoint = values.supabaseUrl ? `${values.supabaseUrl.replace(/\/$/, "")}/functions/v1/${HIT_FUNCTION}` : "";
  return {
    base: "/",
    define: {
      __SUPABASE_URL__: JSON.stringify(values.supabaseUrl),
      __SUPABASE_KEY__: JSON.stringify(values.supabaseKey),
      __OAUTH_CLIENT_ID__: JSON.stringify(values.oauthClientId),
      __HUB_URL__: JSON.stringify(values.hubUrl),
    },
    plugins: [
      hubAssets(values),
      trackerScript(endpoint),
      {
        // Dev server only: Vite injects CSS as inline <style>, which the strict production CSP blocks.
        name: "dev-csp-inline-style",
        transformIndexHtml: {
          order: "post",
          handler: (html, ctx) =>
            ctx.server ? html.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'") : html,
        },
      },
    ],
    resolve: { alias: { "@": path.resolve(ROOT, "src") } },
    server: { port: 5174 },
    test: {
      environment: "jsdom",
      include: ["tests/unit/**/*.test.ts"],
      coverage: {
        provider: "v8",
        reporter: ["text-summary", "lcov"],
        include: ["src/**", "tracker/**", "supabase/functions/hit/lib.ts"],
        exclude: ["src/main.ts", "src/types/**"],
      },
    },
  };
});
