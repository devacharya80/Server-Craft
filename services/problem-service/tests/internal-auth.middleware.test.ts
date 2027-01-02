import express from "express";
import request from "supertest";
import { describe, it, expect, vi } from "vitest";

import { INTERNAL_SERVICE_SECRET_HEADER, errorResponseSchema } from "@servercraft/shared";

import app from "../src/app.js";
import { config } from "../src/config.js";
import { internalAuthMiddleware } from "../src/middlewares/internal-auth-middleware.js";
import { requestIdMiddleware } from "../src/middlewares/request-id.middleware.js";
import { errorMiddleware } from "../src/middlewares/error.middleware.js";

// Prevent real database connections
vi.mock("../src/db.js", () => ({
  prisma: {
    $queryRaw: vi.fn(),
  },
}));

// Create an isolated Express application for middleware testing
const testApp = express();

testApp.use(requestIdMiddleware);

testApp.use("/internal", internalAuthMiddleware);

testApp.get("/internal/test", (_req, res) => {
  res.status(200).json({
    success: true,
  });
});

testApp.use(errorMiddleware);

// Reusable assertion for unauthorized responses
function expectUnauthorized(response: request.Response): void {
  expect(response.status).toBe(401);

  expect(response.body.error.code).toBe("UNAUTHORIZED");

  expect(response.body.error.message).toBe("Unauthorized");

  expect(response.headers["x-request-id"]).toBeDefined();

  expect(response.body.error.requestId).toBe(response.headers["x-request-id"]);

  expect(response.body.error).not.toHaveProperty("stack");

  expect(response.text).not.toContain(config.internalServiceSecret);

  expect(errorResponseSchema.safeParse(response.body).success).toBe(true);
}

describe("Internal authentication middleware", () => {
  // Test 1
  it("allows requests with a valid internal secret", async () => {
    // Act
    const response = await request(testApp)
      .get("/internal/test")
      .set(INTERNAL_SERVICE_SECRET_HEADER, config.internalServiceSecret);

    // Assert
    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
    });

    expect(response.headers["x-request-id"]).toBeDefined();
  });

  // Test 2
  it("rejects requests without a secret header", async () => {
    const response = await request(testApp).get("/internal/test");

    expectUnauthorized(response);
  });

  // Tests 3–6
  it.each([
    ["an empty secret", ""],
    ["an incorrect secret of the same length", "b".repeat(64)],
    ["a shorter secret", "a".repeat(32)],
    ["a longer secret", "a".repeat(128)],
  ])("rejects requests with %s", async (_description, secret) => {
    const response = await request(testApp)
      .get("/internal/test")
      .set(INTERNAL_SERVICE_SECRET_HEADER, secret);

    expectUnauthorized(response);
  });

  // Test 7
  it("returns the same error for missing and incorrect secrets", async () => {
    const missingSecret = await request(testApp).get("/internal/test");

    const incorrectSecret = await request(testApp)
      .get("/internal/test")
      .set(INTERNAL_SERVICE_SECRET_HEADER, "b".repeat(64));

    expectUnauthorized(missingSecret);

    expectUnauthorized(incorrectSecret);

    expect(missingSecret.body.error.code).toBe(incorrectSecret.body.error.code);

    expect(missingSecret.body.error.message).toBe(incorrectSecret.body.error.message);
  });
});

describe("Internal authentication route protection", () => {
  // Test 8
  it("protects internal routes in the actual application", async () => {
    const response = await request(app).get("/internal/test");

    expectUnauthorized(response);
  });

  // Test 9
  it("protects nested internal routes", async () => {
    const response = await request(app).get("/internal/problems/example/test-suites/1");

    expectUnauthorized(response);
  });

  // Test 10
  it("allows authenticated requests past the middleware", async () => {
    const response = await request(app)
      .get("/internal/test")
      .set(INTERNAL_SERVICE_SECRET_HEADER, config.internalServiceSecret);

    // Authentication succeeds, but this endpoint does not exist.
    expect(response.status).toBe(404);

    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  // Test 11
  it("allows public health requests without authentication", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      status: "ok",
      service: "problem-service",
    });
  });
});
