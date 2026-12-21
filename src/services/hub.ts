/* Sign-in and session of the dashboard through the Hub (the Hub kit, `hub/kit`). */
import { DEFAULT_HUB_URL, SupabaseClient, createAuth } from "hub/kit";

/* The app id in the Hub registry: the key of the app in the token's `app_access` claim. */
export const APP_ID = "stats";
/* Schema of this app's tables in the shared Supabase project. */
export const APP_SCHEMA = "stats";
export const SESSION_STORAGE_KEY = "stats.session";
export const OAUTH_STORAGE_KEY = "stats.oauth";

export const SUPABASE_URL = __SUPABASE_URL__;
export const SUPABASE_KEY = __SUPABASE_KEY__;
export const OAUTH_CLIENT_ID = __OAUTH_CLIENT_ID__.trim();
export const HUB_URL = __HUB_URL__ || DEFAULT_HUB_URL;
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const hub = new SupabaseClient({
  url: SUPABASE_URL || "http://localhost:0",
  key: SUPABASE_KEY,
  schema: APP_SCHEMA,
  oauthClientId: OAUTH_CLIENT_ID,
  storageKey: SESSION_STORAGE_KEY,
});

export const auth = createAuth(hub, {
  hubUrl: HUB_URL,
  appId: APP_ID,
  base: import.meta.env.BASE_URL,
  oauthStorageKey: OAUTH_STORAGE_KEY,
});
