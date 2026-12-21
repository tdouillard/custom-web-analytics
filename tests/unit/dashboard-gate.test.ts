import { describe, expect, it } from "vitest";
import { gateOf } from "../../src/gate";

describe("gateOf", () => {
  const signedIn = { signedIn: true, hasAccess: true };
  const noAccess = { signedIn: true, hasAccess: false };
  const signedOut = { signedIn: false, hasAccess: false };

  it("asks for the configuration first, whatever the session", () => {
    expect(gateOf(signedIn, false)).toBe("unconfigured");
    expect(gateOf(signedOut, false)).toBe("unconfigured");
  });

  it("shows the sign-in card when nobody is signed in", () => {
    expect(gateOf(signedOut, true)).toBe("signedOut");
    // A stale access flag is not a session.
    expect(gateOf({ signedIn: false, hasAccess: true }, true)).toBe("signedOut");
  });

  it("refuses a signed-in user who lacks the app", () => {
    expect(gateOf(noAccess, true)).toBe("noAccess");
  });

  it("opens the dashboard only for a signed-in user with access", () => {
    expect(gateOf(signedIn, true)).toBe("ready");
  });
});
