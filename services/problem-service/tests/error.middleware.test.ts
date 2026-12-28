import express from "express";
import request from "supertest";
import { describe, it, expect } from "vitest";

import { errorResponseSchema } from "@servercraft/shared";
import { logger } from "../src/logger.js";

import { requestIdMiddleware } from "../src/middlewares/request-id.middleware.js";
import { errorMiddleware } from "../src/middlewares/error.middleware.js";

describe("Global error middleware", () => {
  it("returns a safe 500 response for unexpected errors", async () => {
    const app = express();
    app.use(requestIdMiddleware);
    app.get("/error", async () => {
      throw new Error("Internal database connection failed");
    });
    app.use(errorMiddleware);
    const response = await request(app).get("/error");
    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe("INTERNAL_ERROR");
    expect(response.body.error.message).toBe("Internal server error");
    expect(response.headers["x-request-id"]).toBeDefined();
    expect(response.body.error.requestId).toBe(response.headers["x-request-id"]);
    expect(response.body.error).not.toHaveProperty("stack");
    expect(response.text).not.toContain("Internal database connection failed");
    const result = errorResponseSchema.safeParse(response.body);
    expect(result.success).toBe(true);
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: response.headers["x-request-id"],
        errorName: "Error",
        statusCode: 500,
      }),
      "Unexpected request error",
    );
  });
});
