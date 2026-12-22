import { describe, it, expect } from "vitest";

import { errorResponseSchema } from "../src/index.js";

describe("Error Response Contract", () => {
  const validResponse = {
    error: {
      code: "NOT_FOUND",
      message: "Problem not found",
      requestId: "req-123",
    },
  };

  it("accepts a valid error response", () => {
    const result = errorResponseSchema.safeParse(validResponse);

    expect(result.success).toBe(true);
  });

  it("rejects an unknown error code", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        ...validResponse.error,
        code: "RANDOM_ERROR",
      },
    });

    expect(result.success).toBe(false);
  });

  it("accepts a validation error with details", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        ...validResponse.error,
        code: "VALIDATION_FAILED",
        message: "Invalid request",
        details: [
          {
            field: "page",
            message: "Page must be greater than zero",
          },
          {
            field: "limit",
            message: "Limit must not exceed 100",
          },
        ],
      },
    });

    expect(result.success).toBe(true);
  });

  it("rejects a missing request ID", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        code: "NOT_FOUND",
        message: "Problem not found",
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty request ID", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        ...validResponse.error,
        requestId: "",
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty message", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        ...validResponse.error,
        message: "",
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects a whitespace-only message", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        ...validResponse.error,
        message: "   ",
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects an unexpected stack property", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        ...validResponse.error,
        stack: "Internal database stack trace",
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid error details", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        ...validResponse.error,
        code: "VALIDATION_FAILED",
        message: "Invalid request",
        details: [
          {
            field: "page",
          },
        ],
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects unknown properties inside error details", () => {
    const result = errorResponseSchema.safeParse({
      error: {
        ...validResponse.error,
        code: "VALIDATION_FAILED",
        message: "Invalid request",
        details: [
          {
            field: "page",
            message: "Invalid page number",
            internalInfo: "Unexpected information",
          },
        ],
      },
    });

    expect(result.success).toBe(false);
  });

  it("rejects unknown top-level properties", () => {
    const result = errorResponseSchema.safeParse({
      ...validResponse,
      debug: true,
    });

    expect(result.success).toBe(false);
  });
});
