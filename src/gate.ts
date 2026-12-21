/* Which screen the app shows: decided from the Hub session only, never from data. */

export type Gate = "unconfigured" | "signedOut" | "noAccess" | "ready";

export interface GateAuth {
  readonly signedIn: boolean;
  readonly hasAccess: boolean;
}

/* `configured`: the Supabase URL and key are set at build time. Without them nothing can be read, so nothing else is shown. */
export function gateOf(auth: GateAuth, configured: boolean): Gate {
  if (!configured) return "unconfigured";
  if (!auth.signedIn) return "signedOut";
  if (!auth.hasAccess) return "noAccess";
  return "ready";
}
