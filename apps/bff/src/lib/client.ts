import { config } from "../config";
import { logger } from "./logger";
import Redis from "ioredis";
import {
  KeycloakClient,
} from "./keycloak";

export const redis = new Redis(config.REDIS_URL);

redis.on("error", (err) => logger.error({ err }, "[REDIS] Redis connection error"))
  .on("connect", () => logger.info("[REDIS] Connected to Redis"))
  .on("ready", () => logger.info("[REDIS] Redis connection is ready"))
  .on("close", () => logger.warn("[REDIS] Redis connection closed"))
  .on("reconnecting", () => logger.info("[REDIS] Reconnecting to Redis"));

export const kc = new KeycloakClient({
  realmUrl: config.KEYCLOAK_REALM_URL,
  externalUrl: config.KEYCLOAK_EXTERNAL_URL,
  clientId: config.KEYCLOAK_CLIENT_ID,
  clientSecret: config.KEYCLOAK_CLIENT_SECRET,
});

kc.checkHealth().then((reachable) => {
  if (reachable) {
    logger.info("[KEYCLOAK] Successfully connected to Keycloak");
  } else {
    logger.error("[KEYCLOAK] Failed to connect to Keycloak OIDC discovery endpoint");
  }
}).catch((err) => {
  logger.error({ err }, "[KEYCLOAK] Error checking Keycloak health");
});