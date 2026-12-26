import { pino, type Logger } from "pino";

export type LogLevel = "trace" | "debug" | "info" | "warn" | "error" | "fatal" | "silent";

export function createLogger(serviceName: string, level: LogLevel = "info"): Logger {
  return pino({
    level,

    base: {
      service: serviceName,
    },

    timestamp: pino.stdTimeFunctions.isoTime,

    redact: {
      paths: [
        "password",
        "accessToken",
        "refreshToken",
        "token",
        "secret",
        "databaseUrl",
        "internalServiceSecret",

        "*.password",
        "*.accessToken",
        "*.refreshToken",
        "*.token",
        "*.secret",
        "*.databaseUrl",
        "*.internalServiceSecret",

        "req.headers.authorization",
        "req.headers.cookie",
        'req.headers["x-internal-service-secret"]',
        'res.headers["set-cookie"]',
      ],

      censor: "[REDACTED]",
    },
  });
}
