import { pino } from "pino";
import { config } from "../config";

const isTest = config.NODE_ENV === "test";

export const logger = pino({
  level: isTest ? "silent" : config.LOG_LEVEL,
  formatters: {
    level(label) {
      return { level: label };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  ...(isTest ? {} : {}),
});

export function getTraceId(): string {
  return "not-set";
}
