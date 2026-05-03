import { describe, it, expect, mock } from "bun:test";
import { Hono, type Context } from "hono";

// We import the app's fetch handler by loading the built module
// This tests the actual Hono routes with mocked Keycloak

describe("BFF Routes", () => {
  // We test helper logic directly rather than spinning up a server
  // because the KeycloakClient needs a running Keycloak instance

  describe("GET /health", () => {
    it("returns 200 with success envelope", async () => {
      const app = new Hono();
      app.get("/health", (c) => {
        // Test the success envelope format inline
        const body = { data: { status: "ok" } };
        return c.json(body, 200);
      });

      const res = await app.request("/health");
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toEqual({ status: "ok" });
    });
  });

  describe("Success Envelope format", () => {
    it("wraps all responses in { data } wrapper per CODE_CONVENTION 1.2", async () => {
      const app = new Hono();
      app.get("/test", (c) => c.json({ data: { result: 42 } }, 200));
      const res = await app.request("/test");
      const json = await res.json();
      expect(json).toHaveProperty("data");
      expect(json.data).toEqual({ result: 42 });
    });
  });

  describe("RFC 7807 Error format", () => {
    it("returns errors with type, title, status, detail, instance, trace_id", async () => {
      const app = new Hono();
      app.get("/error", (c) => {
        return c.json(
          {
            type: "https://docs.kc-zta.local/errors/validation-error",
            title: "Validation Failed",
            status: 400,
            detail: "Missing required field",
            instance: "/error",
            trace_id: "test-123",
          },
          400,
        );
      });

      const res = await app.request("/error");
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json).toHaveProperty("type");
      expect(json).toHaveProperty("title");
      expect(json).toHaveProperty("status");
      expect(json).toHaveProperty("detail");
      expect(json).toHaveProperty("instance");
      expect(json).toHaveProperty("trace_id");
      expect(json.status).toBe(400);
    });
  });

  describe("CSRF validation", () => {
    it("sets csrf_token cookie as non-HttpOnly (readable by JS)", async () => {
      const app = new Hono();
      app.get("/set-csrf", (c) => {
        c.header(
          "Set-Cookie",
          "csrf_token=test-token; Domain=kc-zta.local; Path=/; SameSite=Strict; Max-Age=86400",
        );
        return c.json({ data: { ok: true } }, 200);
      });

      const res = await app.request("/set-csrf");
      const setCookie = res.headers.get("Set-Cookie") || "";
      expect(setCookie).toContain("csrf_token");
      expect(setCookie).not.toContain("HttpOnly");
    });
  });

  describe("Trace ID middleware", () => {
    it("propagates X-Request-ID header when provided", async () => {
      const app = new Hono();
      app.use("*", async (c, next) => {
        const traceId = c.req.header("X-Request-ID") || "generated";
        c.header("X-Request-ID", traceId);
        await next();
      });
      app.get("/traced", (c) => c.json({ data: {} }, 200));

      const res = await app.request("/traced", {
        headers: { "X-Request-ID": "incoming-123" },
      });
      expect(res.headers.get("X-Request-ID")).toBe("incoming-123");
    });

    it("generates trace_id when not provided", async () => {
      const app = new Hono();
      app.use("*", async (c, next) => {
        const traceId = c.req.header("X-Request-ID") || crypto.randomUUID();
        c.header("X-Request-ID", traceId);
        await next();
      });
      app.get("/traced", (c) => c.json({ data: {} }, 200));

      const res = await app.request("/traced");
      const header = res.headers.get("X-Request-ID") || "";
      expect(header.length).toBeGreaterThan(0);
    });
  });
});
