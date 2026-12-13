import { z } from "zod";

const envSchema = z.object({
  PROBLEM_SERVICE_PORT: z.coerce.number().int().min(1).max(65535),

  NODE_ENV: z.enum(["development", "production", "test"]),

  PROBLEM_DATABASE_URL: z
    .string()
    .trim()
    .url()
    .refine((url) => url.startsWith("postgresql://") || url.startsWith("postgres://"), {
      message: "Must be a PostgreSQL connection URL",
    }),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid Problem Service configuration:");

  for (const issue of result.error.issues) {
    console.error(`${issue.path.join(".")}: ${issue.message}`);
  }

  process.exit(1);
}

export const config = Object.freeze({
  port: result.data.PROBLEM_SERVICE_PORT,
  nodeEnv: result.data.NODE_ENV,
  databaseUrl: result.data.PROBLEM_DATABASE_URL,
});
