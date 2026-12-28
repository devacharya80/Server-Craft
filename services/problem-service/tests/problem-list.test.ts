import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

import { errorResponseSchema } from "@servercraft/shared";
import { logger } from "../src/logger.js";

import app from "../src/app.js";

import type { ProblemListItem } from "../src/types/problem.types.js";
import type { Prisma } from "../src/generated/prisma/client.js";

// Create mock database functions
const mocks = vi.hoisted(() => ({
  findMany: vi.fn<(args: Prisma.ProblemFindManyArgs) => Promise<ProblemListItem[]>>(),

  count: vi.fn<(args: Prisma.ProblemCountArgs) => Promise<number>>(),

  transaction: vi.fn((queries: Promise<unknown>[], _options?: unknown) => Promise.all(queries)),
}));

// Replace the real database module
vi.mock("../src/db.js", () => ({
  prisma: {
    problem: {
      findMany: mocks.findMany,
      count: mocks.count,
    },
    $transaction: mocks.transaction,
  },
}));

// Reusable mock problem data
const mockProblem: ProblemListItem = {
  number: 1,
  slug: "in-memory-crud-api",
  title: "In-Memory CRUD API",
  difficulty: "EASY",
  topics: ["REST API", "CRUD", "Express"],
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /problems", () => {
  // Test 1: Default pagination
  it("returns published problems with default pagination", async () => {
    // Arrange
    mocks.findMany.mockResolvedValue([mockProblem]);
    mocks.count.mockResolvedValue(1);

    // Act
    const response = await request(app).get("/problems");

    // Assert
    expect(response.status).toBe(200);

    expect(response.body.data).toEqual([mockProblem]);

    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });

    expect(response.headers["x-request-id"]).toBeDefined();

    expect(mocks.findMany).toHaveBeenCalledTimes(1);
    expect(mocks.count).toHaveBeenCalledTimes(1);
    expect(mocks.transaction).toHaveBeenCalledTimes(1);

    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Array), {
      isolationLevel: "RepeatableRead",
    });
  });

  // Test 2: Custom pagination
  it("returns problems with custom pagination", async () => {
    // Arrange
    const mockProblems: ProblemListItem[] = [
      {
        number: 5,
        slug: "request-validation-api",
        title: "Request Validation API",
        difficulty: "EASY",
        topics: ["Validation", "Express"],
      },
      {
        number: 6,
        slug: "authentication-api",
        title: "Authentication API",
        difficulty: "MEDIUM",
        topics: ["Authentication", "Express"],
      },
    ];

    mocks.findMany.mockResolvedValue(mockProblems);
    mocks.count.mockResolvedValue(7);

    // Act
    const response = await request(app).get("/problems").query({
      page: 3,
      limit: 2,
    });

    // Assert
    expect(response.status).toBe(200);

    expect(response.body.data).toEqual(mockProblems);

    expect(response.body.pagination).toEqual({
      page: 3,
      limit: 2,
      total: 7,
      totalPages: 4,
      hasNextPage: true,
      hasPreviousPage: true,
    });

    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 4,
        take: 2,
      }),
    );
  });

  // Test 3: Difficulty filtering
  it("filters published problems by difficulty", async () => {
    // Arrange
    mocks.findMany.mockResolvedValue([mockProblem]);
    mocks.count.mockResolvedValue(1);

    // Act
    const response = await request(app).get("/problems").query({
      difficulty: "EASY",
    });

    // Assert
    expect(response.status).toBe(200);

    expect(response.body.data).toEqual([mockProblem]);
    expect(response.body.pagination.total).toBe(1);

    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "PUBLISHED",
          difficulty: "EASY",
        },
      }),
    );

    expect(mocks.count).toHaveBeenCalledWith({
      where: {
        status: "PUBLISHED",
        difficulty: "EASY",
      },
    });
  });

  // Test 4: Empty problem library
  it("returns an empty list when no problems match", async () => {
    // Arrange
    mocks.findMany.mockResolvedValue([]);
    mocks.count.mockResolvedValue(0);

    // Act
    const response = await request(app).get("/problems").query({
      difficulty: "HARD",
    });

    // Assert
    expect(response.status).toBe(200);

    expect(response.body.data).toEqual([]);

    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  // Test 5: Page beyond available records
  it("returns an empty list for a page beyond available records", async () => {
    // Arrange
    mocks.findMany.mockResolvedValue([]);
    mocks.count.mockResolvedValue(1);

    // Act
    const response = await request(app).get("/problems").query({
      page: 2,
      limit: 10,
    });

    // Assert
    expect(response.status).toBe(200);

    expect(response.body.data).toEqual([]);

    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 10,
      total: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: true,
    });
  });

  // Test 6: Invalid page
  it("rejects a negative page number", async () => {
    const response = await request(app).get("/problems").query({
      page: -1,
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");

    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "page",
        }),
      ]),
    );

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

    expect(mocks.findMany).not.toHaveBeenCalled();
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  // Test 7: Invalid limit
  it("rejects a limit greater than 100", async () => {
    const response = await request(app).get("/problems").query({
      limit: 101,
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");

    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "limit",
        }),
      ]),
    );

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  // Test 8: Invalid difficulty
  it("rejects an invalid difficulty", async () => {
    const response = await request(app).get("/problems").query({
      difficulty: "EXPERT",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");

    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "difficulty",
        }),
      ]),
    );

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  // Test 9: Unknown query parameters
  it("rejects unknown query parameters", async () => {
    const response = await request(app).get("/problems").query({
      admin: true,
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  // Test 10: Excessive pagination offset
  it("rejects an excessively large pagination offset", async () => {
    const response = await request(app).get("/problems").query({
      page: 999999999,
      limit: 100,
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_FAILED");

    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "page",
          message: "Requested page exceeds the supported pagination range",
        }),
      ]),
    );

    expect(mocks.findMany).not.toHaveBeenCalled();
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  // Test 11: Published-only filtering
  it("queries only published problems", async () => {
    mocks.findMany.mockResolvedValue([mockProblem]);
    mocks.count.mockResolvedValue(1);

    const response = await request(app).get("/problems");

    expect(response.status).toBe(200);

    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "PUBLISHED",
        },
        orderBy: {
          number: "asc",
        },
        skip: 0,
        take: 10,
      }),
    );

    expect(mocks.count).toHaveBeenCalledWith({
      where: {
        status: "PUBLISHED",
      },
    });
  });

  // Test 12: Public field selection
  it("selects only public problem listing fields", async () => {
    mocks.findMany.mockResolvedValue([mockProblem]);
    mocks.count.mockResolvedValue(1);

    const response = await request(app).get("/problems");

    expect(response.status).toBe(200);

    expect(mocks.findMany).toHaveBeenCalledWith({
      where: {
        status: "PUBLISHED",
      },
      select: {
        number: true,
        slug: true,
        title: true,
        difficulty: true,
        topics: true,
      },
      orderBy: {
        number: "asc",
      },
      skip: 0,
      take: 10,
    });

    expect(Object.keys(response.body.data[0]).sort()).toEqual(
      ["number", "slug", "title", "difficulty", "topics"].sort(),
    );
  });

  // Test 13: Unexpected database failure
  it("returns a safe 500 response when the database fails", async () => {
    // Arrange

    mocks.findMany.mockRejectedValue(new Error("Internal database connection failed"));

    mocks.count.mockResolvedValue(0);

    // Act
    const response = await request(app).get("/problems");

    // Assert
    expect(response.status).toBe(500);

    expect(response.body.error.code).toBe("INTERNAL_ERROR");

    expect(response.body.error.message).toBe("Internal server error");

    expect(response.body.error.requestId).toBe(response.headers["x-request-id"]);

    expect(response.body.error).not.toHaveProperty("stack");

    expect(response.text).not.toContain("Internal database connection failed");

    expect(errorResponseSchema.safeParse(response.body).success).toBe(true);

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
