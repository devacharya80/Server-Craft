import { describe, it, expect } from "vitest";
import { runtimeManifestSchema } from "../src/index.js";

const manifest = {
  stack: "node-express",
  runtime: "NODEJS",
  runtimeVersion: "24",
  framework: "express",
  frameworkVersion: "5",
  allowedPackages: ["express"],
  port: 3000,
  startupTimeoutMs: 5000,
  executionTimeoutMs: 10000,
  memoryLimitMb: 128,
  cpuLimit: 0.5,
  entryPoint: "src/app.js",
};

describe("Runtime manifest contract", () => {
  it("accepts a valid manifest", () => {
    expect(runtimeManifestSchema.safeParse(manifest).success).toBe(true);
  });

  it("rejects an unsupported stack", () => {
    expect(
      runtimeManifestSchema.safeParse({
        ...manifest,
        stack: "python-fastapi",
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid port", () => {
    expect(
      runtimeManifestSchema.safeParse({
        ...manifest,
        port: 70000,
      }).success,
    ).toBe(false);
  });

  it("rejects path traversal", () => {
    expect(
      runtimeManifestSchema.safeParse({
        ...manifest,
        entryPoint: "../app.js",
      }).success,
    ).toBe(false);
  });

  it("rejects an absolute entry point", () => {
    expect(
      runtimeManifestSchema.safeParse({
        ...manifest,
        entryPoint: "/src/app.js",
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown property", () => {
    expect(
      runtimeManifestSchema.safeParse({
        ...manifest,
        unknownProperty: true,
      }).success,
    ).toBe(false);
  });
});
