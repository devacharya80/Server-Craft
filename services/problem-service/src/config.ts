import { z } from "zod";
import { createLogger } from "@servercraft/shared/logger";

const envSchema = z.object({
  PROBLEM_SERVICE_PORT: z.coerce.number().int().min(1).max(65535),

  PROBLEM_SERVICE_HOST: z.string().trim().min(1).default("127.0.0.1"),

  NODE_ENV: z.enum(["development", "production", "test"]),

  PROBLEM_DATABASE_URL: z
    .string()
    .trim()
    .url()
    .refine((url) => url.startsWith("postgresql://") || url.startsWith("postgres://"), {
      message: "Must be a PostgreSQL connection URL",
    }),

  PROBLEM_SERVICE_LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal", "silent"])
    .default("info"),

  INTERNAL_SERVICE_SECRET: z.string().regex(/^[a-f0-9]{64}$/, {
    message: "Must be a 64-character hexadecimal secret",
  }),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const startupLogger = createLogger("problem-service");

  const issues = result.error.issues.map((issue) => ({
    field: issue.path.join("."),
    code: issue.code,
  }));

  startupLogger.fatal({ issues }, "Invalid Problem Service configuration");

  process.exit(1);
}

export const config = Object.freeze({
  port: result.data.PROBLEM_SERVICE_PORT,
  host: result.data.PROBLEM_SERVICE_HOST,
  nodeEnv: result.data.NODE_ENV,
  databaseUrl: result.data.PROBLEM_DATABASE_URL,
  logLevel: result.data.PROBLEM_SERVICE_LOG_LEVEL,
  internalServiceSecret: result.data.INTERNAL_SERVICE_SECRET,
});
