import { describe, it, expect, beforeEach, mock } from "bun:test";
import {
  KeycloakClient,
  KeycloakError,
  generateCsrfToken,
  encryptAesGcm,
  decryptAesGcm,
} from "../keycloak";

// ---------------------------------------------------------------------------
// AES-GCM Crypto Tests
// ---------------------------------------------------------------------------
describe("Crypto", () => {
  const key = Buffer.alloc(32, "A").toString("base64");

  it("encrypts and decrypts round-trip correctly", () => {
    const plaintext = "hello-world-test-data";
    const encrypted = encryptAesGcm(plaintext, key);
    expect(encrypted).not.toBe(plaintext);
    const decrypted = decryptAesGcm(encrypted, key);
    expect(decrypted).toBe(plaintext);
  });

  it("produces different ciphertexts for same plaintext (random IV)", () => {
    const c1 = encryptAesGcm("same", key);
    const c2 = encryptAesGcm("same", key);
    expect(c1).not.toBe(c2);
  });

  it("throws on invalid ciphertext", () => {
    expect(() => decryptAesGcm("invalid", key)).toThrow();
  });
});

// ---------------------------------------------------------------------------
// CSRF Token Generation
// ---------------------------------------------------------------------------
describe("CSRF Token", () => {
  it("generates a 64-character hex string", () => {
    const token = generateCsrfToken();
    expect(token.length).toBe(64);
    expect(/^[a-f0-9]+$/.test(token)).toBe(true);
  });

  it("generates unique tokens", () => {
    const t1 = generateCsrfToken();
    const t2 = generateCsrfToken();
    expect(t1).not.toBe(t2);
  });
});

// ---------------------------------------------------------------------------
// Keycloak Client Tests
// ---------------------------------------------------------------------------
describe("KeycloakClient", () => {
  let client: KeycloakClient;

  beforeEach(() => {
    client = new KeycloakClient({
      realmUrl: "http://keycloak:8080/realms/test",
      clientId: "test-client",
      clientSecret: "test-secret",
    });
  });

  describe("generatePkceVerifier", () => {
    it("generates a valid PKCE pair", () => {
      const pkce = client.generatePkceVerifier();
      expect(pkce.codeVerifier.length).toBeGreaterThan(0);
      expect(pkce.codeChallenge.length).toBeGreaterThan(0);
      expect(pkce.codeVerifier).not.toBe(pkce.codeChallenge);
    });
  });

  describe("exchangeCode", () => {
    it("returns tokens on successful exchange", async () => {
      const mockTokens = {
        access_token: "access-123",
        refresh_token: "refresh-456",
        expires_in: 300,
        token_type: "Bearer",
      };

      (globalThis.fetch as any) = mock(() =>
        Promise.resolve(
          new Response(JSON.stringify(mockTokens), { status: 200 }),
        ),
      );

      const tokens = await client.exchangeCode("code", "http://callback", "verifier");
      expect(tokens.access_token).toBe("access-123");
      expect(tokens.refresh_token).toBe("refresh-456");
    });

    it("throws KeycloakError on failed exchange", async () => {
      (globalThis.fetch as any) = mock(() =>
        Promise.resolve(
          new Response('{"error":"invalid_grant"}', { status: 400 }),
        ),
      );

      await expect(
        client.exchangeCode("bad-code", "http://callback", "verifier"),
      ).rejects.toThrow(KeycloakError);
    });
  });

  describe("refreshToken", () => {
    it("returns new tokens on successful refresh", async () => {
      (globalThis.fetch as any) = mock(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({ access_token: "new-access", expires_in: 300, token_type: "Bearer" }),
            { status: 200 },
          ),
        ),
      );

      const tokens = await client.refreshToken("old-refresh");
      expect(tokens.access_token).toBe("new-access");
    });
  });

  describe("userinfo", () => {
    it("returns user info from Keycloak", async () => {
      const mockUser = { sub: "user-123", email: "test@example.com" };
      (globalThis.fetch as any) = mock(() =>
        Promise.resolve(
          new Response(JSON.stringify(mockUser), { status: 200 }),
        ),
      );

      const info = await client.userinfo("access-token");
      expect(info.sub).toBe("user-123");
    });
  });

  describe("checkHealth", () => {
    it("returns true when Keycloak is reachable", async () => {
      (globalThis.fetch as any) = mock(() =>
        Promise.resolve(new Response("{}", { status: 200 })),
      );
      const healthy = await client.checkHealth();
      expect(healthy).toBe(true);
    });

    it("returns false when Keycloak is unreachable", async () => {
      (globalThis.fetch as any) = mock(() => Promise.reject(new Error("Connection refused")));
      const healthy = await client.checkHealth();
      expect(healthy).toBe(false);
    });
  });
});
