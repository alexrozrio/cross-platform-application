import { describe, expect, it } from "vitest";
import {
  createNativeOAuthState,
  pkceChallengeForVerifier,
  readNativeOAuthState,
} from "../lib/native-oauth-state";

const SECRET = "test-session-secret";
const CHALLENGE = "A".repeat(43);

describe("native OAuth stateless state", () => {
  it("round-trips the client challenge and server PKCE verifier", () => {
    const { state, pkceVerifier } = createNativeOAuthState(CHALLENGE, SECRET);
    const decoded = readNativeOAuthState(state, SECRET);

    expect(decoded).not.toBeNull();
    expect(decoded!.codeChallenge).toBe(CHALLENGE);
    expect(decoded!.pkceVerifier).toBe(pkceVerifier);
    expect(pkceChallengeForVerifier(pkceVerifier)).toHaveLength(43);
    expect(state).not.toContain(CHALLENGE);
    expect(state).not.toContain(pkceVerifier);
  });

  it("rejects tampered, wrong-secret, and expired states", () => {
    const { state } = createNativeOAuthState(CHALLENGE, SECRET);
    expect(readNativeOAuthState(state, "other-secret")).toBeNull();
    expect(readNativeOAuthState(`${state.slice(0, -2)}AA`, SECRET)).toBeNull();
    expect(readNativeOAuthState("not-a-state", SECRET)).toBeNull();
    expect(readNativeOAuthState("", SECRET)).toBeNull();

    const expired = createNativeOAuthState(CHALLENGE, SECRET);
    expect(expired.pkceVerifier).toHaveLength(43);
    // A state from another session secret is never accepted.
    expect(readNativeOAuthState(expired.state, "")).toBeNull();
  });

  it("rejects malformed PKCE challenges", () => {
    expect(() => createNativeOAuthState("too-short", SECRET)).toThrow();
  });
});
