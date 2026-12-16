import { z } from "zod";

export const runtimeManifestSchema = z.strictObject({
  stack: z.enum(["node-express"]),
  runtime: z.enum(["NODEJS"]),
  runtimeVersion: z.string().trim().min(1),
  framework: z.literal("express"),
  frameworkVersion: z.string().trim().min(1),
  allowedPackages: z.array(z.string().trim().min(1)),
  port: z.number().int().min(1).max(65535),
  startupTimeoutMs: z.number().int().min(1).max(30000),
  executionTimeoutMs: z.number().int().min(1).max(60000),
  memoryLimitMb: z.number().int().min(64).max(512),
  cpuLimit: z.number().min(0.1).max(2),
  entryPoint: z
    .string()
    .trim()
    .min(1)
    .regex(/^[a-zA-Z0-9._-]+(\/[a-zA-Z0-9._-]+)*$/, {
      message: "Entry point must be a valid relative file path",
    })
    .refine((path) => path.split("/").every((segment) => segment !== ".." && segment !== "."), {
      message: "Entry point must not contain path traversal segments",
    }),
});

export type RuntimeManifest = z.infer<typeof runtimeManifestSchema>;
