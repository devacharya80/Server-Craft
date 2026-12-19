/// <reference types="node" />

import { existsSync } from "node:fs";
import { env, loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { defineConfig } from "prisma/config";

const envPath = fileURLToPath(new URL("../../.env", import.meta.url));

if (existsSync(envPath)) {
  loadEnvFile(envPath);
}

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
    seed: "tsx --env-file-if-exists=../../.env prisma/seed.ts",
  },

  datasource: {
    url: env.PROBLEM_DATABASE_URL ?? "",
    shadowDatabaseUrl: env.PROBLEM_SHADOW_DATABASE_URL,
  },
});
