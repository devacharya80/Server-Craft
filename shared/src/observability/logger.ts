import { pino, type DestinationStream, type Logger } from "pino";

export type LogLevel = "trace" | "debug" | "info" | "warn" | "error" | "fatal" | "silent";

const sensitiveFields = [
  "password",
  "accessToken",
  "refreshToken",
  "token",
  "secret",
  "databaseUrl",
  "shadowDatabaseUrl",
  "connectionString",
  "internalServiceSecret",
  "DATABASE_URL",
  "PROBLEM_DATABASE_URL",
  "PROBLEM_SHADOW_DATABASE_URL",
  "INTERNAL_SERVICE_SECRET",
];

export function createLogger(
  serviceName: string,
  level: LogLevel = "info",
  destination?: DestinationStream,
): Logger {
  return pino(
    {
      level,
      base: { service: serviceName },
      timestamp: pino.stdTimeFunctions.isoTime,
      redact: {
        paths: [
          ...sensitiveFields.flatMap((field) => [field, `*.${field}`]),
          '["x-internal-service-secret"]',
          'headers["x-internal-service-secret"]',
          "req.headers.authorization",
          "req.headers.cookie",
          'req.headers["x-internal-service-secret"]',
          'res.headers["set-cookie"]',
          "headers.authorization",
          "headers.cookie",
        ],
        censor: "[REDACTED]",
      },
    },
    destination,
  );
}
