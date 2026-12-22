import { describe, it, expect } from "vitest";

import {
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ConflictError,
  ForbiddenError,
} from "../src/index.js";

describe("AppError", () => {
  it("initializes the error properties correctly", () => {
    const error = new AppError(404, "NOT_FOUND", "Problem not found");

    expect(error.statusCode).toBe(404);
    expect(error.code).toBe("NOT_FOUND");
    expect(error.message).toBe("Problem not found");
    expect(error.isExpected).toBe(true);
    expect(error.details).toBeUndefined();
  });

  it("inherits from the built-in Error class", () => {
    const error = new AppError(404, "NOT_FOUND", "Problem not found");

    expect(error).toBeInstanceOf(Error);
  });

  it("supports unexpected errors", () => {
    const error = new AppError(500, "INTERNAL_ERROR", "Something went wrong", undefined, false);

    expect(error.statusCode).toBe(500);
    expect(error.code).toBe("INTERNAL_ERROR");
    expect(error.isExpected).toBe(false);
  });
});

describe("HTTP error subclasses", () => {
  it("creates a NotFoundError", () => {
    const error = new NotFoundError("Problem not found");

    expect(error.statusCode).toBe(404);
    expect(error.code).toBe("NOT_FOUND");
    expect(error.message).toBe("Problem not found");
    expect(error.isExpected).toBe(true);
    expect(error.details).toBeUndefined();
    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
  });

  it("creates an UnauthorizedError", () => {
    const error = new UnauthorizedError("Authentication required");

    expect(error.statusCode).toBe(401);
    expect(error.code).toBe("UNAUTHORIZED");
    expect(error.message).toBe("Authentication required");
    expect(error.isExpected).toBe(true);
    expect(error.details).toBeUndefined();
    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
  });

  it("creates a ForbiddenError", () => {
    const error = new ForbiddenError("Access denied");

    expect(error.statusCode).toBe(403);
    expect(error.code).toBe("FORBIDDEN");
    expect(error.message).toBe("Access denied");
    expect(error.isExpected).toBe(true);
    expect(error.details).toBeUndefined();
    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
  });

  it("creates a ConflictError", () => {
    const error = new ConflictError("Problem already exists");

    expect(error.statusCode).toBe(409);
    expect(error.code).toBe("CONFLICT");
    expect(error.message).toBe("Problem already exists");
    expect(error.isExpected).toBe(true);
    expect(error.details).toBeUndefined();
    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
  });

  it("creates a ValidationError", () => {
    const error = new ValidationError("Invalid request");

    expect(error.statusCode).toBe(400);
    expect(error.code).toBe("VALIDATION_FAILED");
    expect(error.message).toBe("Invalid request");
    expect(error.isExpected).toBe(true);
    expect(error.details).toBeUndefined();
    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
  });

  it("preserves validation error details", () => {
    const details = [
      {
        field: "page",
        message: "Page must be greater than zero",
      },
      {
        field: "limit",
        message: "Limit must not exceed 100",
      },
    ];

    const error = new ValidationError("Invalid request", details);

    expect(error.details).toEqual(details);
    expect(error.details).toHaveLength(2);
  });

  it("uses the default message when no message is provided", () => {
    const error = new NotFoundError();

    expect(error.message).toBe("Not Found");
  });
});
