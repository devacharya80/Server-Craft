import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import app from "../src/app.js";
import { prisma } from "../src/db.js";
import { logger } from "../src/logger.js";

vi.mock("../src/db.js", () => ({
  prisma: { $queryRaw: vi.fn() },
}));

const traceId = "4bf92f3577b34da6a3ce929d0e0e4736";
const parentId = "00f067aa0ba902b7";

describe("HTTP request logging", () => {
  it("uses the trace ID in the response header, error body and warning", async () => {
    const response = await request(app)
      .get("/problems/INVALID_SLUG?token=private-value")
      .set("traceparent", `00-${traceId}-${parentId}-01`)
      .set("x-internal-service-secret", "private-value")
      .expect(400);

    expect(response.headers["x-request-id"]).toBe(traceId);
    expect(response.body.error.requestId).toBe(traceId);
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
      {
        requestId: traceId,
        method: "GET",
        route: "/problems/:slug",
        statusCode: 400,
        durationMs: expect.any(Number),
      },
      "HTTP client error",
    );
    expect(JSON.stringify(vi.mocked(logger.warn).mock.calls)).not.toContain("private-value");
  });

  it("generates a fresh ID for each request without a trace and logs successful requests", async () => {
    const first = await request(app).get("/health").expect(200);
    const second = await request(app).get("/health").expect(200);
    const requestId = first.headers["x-request-id"];
    expect(requestId).toBeTruthy();
    expect(second.headers["x-request-id"]).not.toBe(requestId);
    expect(logger.info).toHaveBeenCalledWith(
      expect.objectContaining({ requestId, route: "/health", statusCode: 200 }),
      "HTTP request completed",
    );
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it.each([
    "malformed",
    `00-${"0".repeat(32)}-${parentId}-01`,
    `00-${traceId}-${"0".repeat(16)}-01`,
  ])("generates an ID for invalid traceparent %s", async (header) => {
    const response = await request(app).get("/health").set("traceparent", header).expect(200);
    expect(response.headers["x-request-id"]).toMatch(/^[a-f0-9-]{36}$/);
  });

  it("logs a failed readiness check without the database error or connection URL", async () => {
    const url = "postgresql://user:private-value@localhost/db";
    vi.mocked(prisma.$queryRaw).mockRejectedValueOnce(new Error(url));
    const response = await request(app).get("/ready").expect(503);
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(
      {
        requestId: response.headers["x-request-id"],
        method: "GET",
        route: "/ready",
        statusCode: 503,
        durationMs: expect.any(Number),
      },
      "HTTP request failed",
    );
    expect(JSON.stringify(vi.mocked(logger.error).mock.calls)).not.toContain(url);
  });
});
