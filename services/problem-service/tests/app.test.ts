import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

import app from "../src/app.js";
import { prisma } from "../src/db.js";
import { errorResponseSchema } from "@servercraft/shared";

// Replace the real database module with a mock
vi.mock("../src/db.js", () => ({
  prisma: {
    $queryRaw: vi.fn(),
  },
}));

// Reset mock behaviour and call history before every test
beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /health", () => {
  it("returns a healthy service response", async () => {
    // Act
    const response = await request(app).get("/health");

    // Assert
    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      status: "ok",
      service: "problem-service",
    });

    expect(response.headers["x-request-id"]).toBeDefined();

    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});

describe("GET /ready", () => {
  it("returns 200 when the database is available", async () => {
    // Arrange
    vi.mocked(prisma.$queryRaw).mockResolvedValue([{ result: 1 }]);

    // Act
    const response = await request(app).get("/ready");

    // Assert
    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      status: "ready",
      service: "problem-service",
    });

    expect(response.headers["x-request-id"]).toBeDefined();

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it("returns 503 when the database is unavailable", async () => {
    // Arrange
    vi.mocked(prisma.$queryRaw).mockRejectedValue(new Error("Database unavailable"));

    // Act
    const response = await request(app).get("/ready");

    // Assert
    expect(response.status).toBe(503);

    expect(response.body).toEqual({
      status: "not ready",
      service: "problem-service",
    });

    expect(response.headers["x-request-id"]).toBeDefined();

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });
});

describe("Unknown routes", () => {
  it("returns a standard 404 error response", async () => {
    const response = await request(app).get("/unknown");

    expect(response.status).toBe(404);

    expect(response.headers["content-type"]).toContain("application/json");

    expect(response.headers["x-request-id"]).toBeDefined();

    expect(response.body.error.code).toBe("NOT_FOUND");

    expect(response.body.error.message).toBe("Route not found");

    expect(response.body.error.requestId).toBe(response.headers["x-request-id"]);

    const result = errorResponseSchema.safeParse(response.body);

    expect(result.success).toBe(true);

    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});
