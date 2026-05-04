import { z } from "zod";

const envSchema = z.object({
  BFF_HOST: z.string().default("0.0.0.0"),
  BFF_PORT: z.coerce.number().int().default(3001),
  FRONTEND_URL: z
    .string()
    .default("https://kc-zta.local")
    .transform((s) => s.split(",").map((u) => u.trim())),
  KEYCLOAK_REALM_URL: z.string().url().default("http://keycloak:8080/realms/kc-zta"),
  KEYCLOAK_EXTERNAL_URL: z.string().url().default("https://keycloak.kc-zta.local/realms/kc-zta"),
  KEYCLOAK_CLIENT_ID: z.string().min(1).default("bff-client"),
  KEYCLOAK_CLIENT_SECRET: z.string().min(1).default("bff-client-secret"),
  REDIRECT_URI: z.string().url().default("https://kc-zta.local/auth/callback"),
  COOKIE_DOMAIN: z.string().default("kc-zta.local"),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  ENCRYPT_KEY: z
    .string()
    .min(32)
    .default("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="),
  REDIS_URL: z.string().url().default("redis://valkey:6379/0"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("production"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Config = z.infer<typeof envSchema>;

function validateEnv(): Config {
  const raw = {
    BFF_HOST: process.env.BFF_HOST,
    BFF_PORT: process.env.BFF_PORT,
    FRONTEND_URL: process.env.FRONTEND_URL,
    KEYCLOAK_REALM_URL: process.env.KEYCLOAK_REALM_URL,
    KEYCLOAK_EXTERNAL_URL: process.env.KEYCLOAK_EXTERNAL_URL,
    KEYCLOAK_CLIENT_ID: process.env.KEYCLOAK_CLIENT_ID,
    KEYCLOAK_CLIENT_SECRET: process.env.KEYCLOAK_CLIENT_SECRET,
    REDIRECT_URI: process.env.REDIRECT_URI,
    COOKIE_DOMAIN: process.env.COOKIE_DOMAIN,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    ENCRYPT_KEY: process.env.ENCRYPT_KEY,
    REDIS_URL: process.env.REDIS_URL,
    NODE_ENV: process.env.NODE_ENV,
    LOG_LEVEL: process.env.LOG_LEVEL,
  };

  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const errors = result.error.flatten().fieldErrors;
    const msg = Object.entries(errors)
      .map(([k, v]) => `${k}: ${v?.join(", ")}`)
      .join("; ");
    throw new Error(`Invalid configuration: ${msg}`);
  }
  return result.data;
}

export const config = validateEnv();
