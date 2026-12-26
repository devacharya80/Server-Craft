import { describe, it, vi, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";

import { errorResponseSchema } from "@servercraft/shared";

import app from "../src/app.js";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
}));

vi.mock("../src/db.js", () => ({
  prisma: {
    problem: {
      findUnique: mocks.findUnique,
    },
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const mockProblem = {
  number: 1,
  slug: "in-memory-crud-api",
  title: "In-Memory CRUD API",
  difficulty: "EASY",
  topics: ["REST API", "CRUD", "Express"],

  description: "Build an Express REST API using in-memory storage.",

  constraints: ["Use Express", "Use in-memory storage"],

  examples: [
    {
      title: "Retrieve all items",
      request: {
        method: "GET",
        path: "/items",
      },
      response: {
        status: 200,
        body: [],
      },
    },
  ],

  starterFiles: [
    {
      path: "src/app.js",
      content: "const express = require('express');",
      isReadOnly: false,
    },
  ],

  runtimeManifest: {
    stack: "node-express",
    allowedPackages: ["express"],
  },
};

describe("GET /problems/:slug", () => {
  it("returns a published problem by slug", async () => {
    mocks.findUnique.mockResolvedValue(mockProblem);
    const response = await request(app).get("/problems/in-memory-crud-api");
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(mockProblem);
    expect(response.headers["x-request-id"]).toBeDefined();
    expect(mocks.findUnique).toHaveBeenCalledTimes(1);
  });

  it("rejects an invalid problem slug", async () => {
    const response = await request(app).get("/problems/HELLO_WORLD");
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "slug",
        }),
      ]),
    );
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("returns 404 when the problem does not exist", async () => {
    mocks.findUnique.mockResolvedValue(null);
    const response = await request(app).get("/problems/unkown-problem");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(response.body.error.message).toBe("Problem not found");
    expect(response.body.error.requestId).toBe(response.headers["x-request-id"]);
    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);
    expect(mocks.findUnique).toHaveBeenCalledTimes(1);
  });

  it("queries only published problems by slug", async () => {
    mocks.findUnique.mockResolvedValue(mockProblem);
    const response = await request(app).get("/problems/in-memory-crud-api");
    expect(response.status).toBe(200);
    expect(mocks.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          slug: "in-memory-crud-api",
          status: "PUBLISHED",
        },
      }),
    );
  });

  it("never exposes hidden test suites or runtime snapshots", async () => {
    // Arrange
    const problemWithPrivateData = {
      ...mockProblem,

      testSuites: [
        {
          version: 1,
          testCases: {
            contractVersion: 1,
            tests: [
              {
                id: "secret-hidden-test",
                name: "Confidential evaluation test",
              },
            ],
          },
          runtimeSnapshot: {
            stack: "node-express",
            memoryLimitMb: 512,
            executionTimeoutMs: 60000,
          },
        },
      ],
    };

    mocks.findUnique.mockResolvedValue(problemWithPrivateData);
    // Act
    const response = await request(app).get("/problems/in-memory-crud-api");
    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: mockProblem,
    });
    expect(response.body.data).not.toHaveProperty("testSuites");
    expect(response.text).not.toContain("testCases");
    expect(response.text).not.toContain("runtimeSnapshot");
    expect(response.text).not.toContain("secret-hidden-test");
    expect(response.text).not.toContain("Confidential evaluation test");
  });

  it("selects and exposes only public runtime manifest fields", async () => {
    // Arrange
    mocks.findUnique.mockResolvedValue(mockProblem);

    // Act
    const response = await request(app).get("/problems/in-memory-crud-api");

    // Assert
    expect(response.status).toBe(200);

    expect(response.body.data.runtimeManifest).toEqual({
      stack: "node-express",
      allowedPackages: ["express"],
    });

    expect(mocks.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          runtimeManifest: {
            select: {
              stack: true,
              allowedPackages: true,
            },
          },
        }),
      }),
    );

    const manifest = response.body.data.runtimeManifest;

    expect(manifest).not.toHaveProperty("port");
    expect(manifest).not.toHaveProperty("entryPoint");
    expect(manifest).not.toHaveProperty("memoryLimitMb");
    expect(manifest).not.toHaveProperty("cpuLimit");
    expect(manifest).not.toHaveProperty("startupTimeoutMs");
    expect(manifest).not.toHaveProperty("executionTimeoutMs");
  });

  it("returns 500 when the runtime manifest is missing", async () => {
    // Arrange
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    mocks.findUnique.mockResolvedValue({
      ...mockProblem,
      runtimeManifest: null,
    });

    // Act
    const response = await request(app).get("/problems/in-memory-crud-api");

    // Assert
    expect(response.status).toBe(500);

    expect(response.body.error.code).toBe("INTERNAL_ERROR");

    expect(response.body.error.message).toBe("Internal server error");

    expect(response.body.error.requestId).toBe(response.headers["x-request-id"]);

    expect(response.text).not.toContain("Published problem is missing its runtime manifest");

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

    expect(consoleSpy).toHaveBeenCalledTimes(1);
  });

  it("returns 500 when stored examples are invalid", async () => {
    // Arrange
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    mocks.findUnique.mockResolvedValue({
      ...mockProblem,
      examples: [
        {
          title: "Invalid example",
          request: {
            method: "INVALID_METHOD",
            path: "/items",
          },
          response: {
            status: 200,
          },
        },
      ],
    });

    // Act
    const response = await request(app).get("/problems/in-memory-crud-api");

    // Assert
    expect(response.status).toBe(500);

    expect(response.body.error.code).toBe("INTERNAL_ERROR");

    expect(response.body.error.message).toBe("Internal server error");

    expect(response.body.error).not.toHaveProperty("stack");

    expect(response.body.error).not.toHaveProperty("details");

    expect(response.text).not.toContain("INVALID_METHOD");

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

    expect(consoleSpy).toHaveBeenCalledTimes(1);
  });

  it("returns 500 when stored runtime configuration is invalid", async () => {
    // Arrange
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    mocks.findUnique.mockResolvedValue({
      ...mockProblem,
      runtimeManifest: {
        stack: "unsupported-stack",
        allowedPackages: ["express"],
      },
    });

    // Act
    const response = await request(app).get("/problems/in-memory-crud-api");

    // Assert
    expect(response.status).toBe(500);

    expect(response.body.error.code).toBe("INTERNAL_ERROR");

    expect(response.body.error.message).toBe("Internal server error");

    expect(response.text).not.toContain("unsupported-stack");

    expect(response.body.error).not.toHaveProperty("stack");

    expect(response.body.error).not.toHaveProperty("details");

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

    expect(consoleSpy).toHaveBeenCalledTimes(1);
  });

  it("returns a safe 500 response when the database fails", async () => {
    // Arrange
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    mocks.findUnique.mockRejectedValue(new Error("Internal database connection failed"));

    // Act
    const response = await request(app).get("/problems/in-memory-crud-api");

    // Assert
    expect(response.status).toBe(500);

    expect(response.body.error.code).toBe("INTERNAL_ERROR");

    expect(response.body.error.message).toBe("Internal server error");

    expect(response.body.error.requestId).toBe(response.headers["x-request-id"]);

    expect(response.body.error).not.toHaveProperty("stack");

    expect(response.text).not.toContain("Internal database connection failed");

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

    expect(consoleSpy).toHaveBeenCalledTimes(1);
  });
});
