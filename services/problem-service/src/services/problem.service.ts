import {
  ValidationError,
  NotFoundError,
  problemExamplesSchema,
  runtimeManifestSchema,
} from "@servercraft/shared";

import { prisma } from "../db.js";

import type { Prisma } from "../generated/prisma/client.js";
import type { ProblemListQuery } from "../schema/problem.schema.js";
import type { ProblemListResponse, ProblemDetailResponse } from "../types/problem.types.js";

// Public runtime manifest validation schema
const publicRuntimeManifestSchema = runtimeManifestSchema.pick({
  stack: true,
  allowedPackages: true,
});

// Retrieve published problems with pagination and filtering
export async function listProblems(query: ProblemListQuery): Promise<ProblemListResponse> {
  const { page, limit, difficulty } = query;

  const skip = (page - 1) * limit;

  if (!Number.isSafeInteger(skip) || skip > 2_147_483_647) {
    throw new ValidationError("Invalid query parameters", [
      {
        field: "page",
        message: "Requested page exceeds the supported pagination range",
      },
    ]);
  }

  const where: Prisma.ProblemWhereInput = {
    status: "PUBLISHED",
  };

  if (difficulty) {
    where.difficulty = difficulty;
  }

  const [problems, total] = await prisma.$transaction(
    [
      prisma.problem.findMany({
        where,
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
        skip,
        take: limit,
      }),

      prisma.problem.count({
        where,
      }),
    ],
    {
      isolationLevel: "RepeatableRead",
    },
  );

  const totalPages = Math.ceil(total / limit);
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  return {
    data: problems,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage,
      hasPreviousPage,
    },
  };
}

// Retrieve a single published problem by slug
export async function getProblemBySlug(slug: string): Promise<ProblemDetailResponse> {
  const problem = await prisma.problem.findUnique({
    where: {
      slug,
      status: "PUBLISHED",
    },

    select: {
      number: true,
      slug: true,
      title: true,
      description: true,
      topics: true,
      difficulty: true,
      examples: true,
      constraints: true,

      starterFiles: {
        select: {
          path: true,
          content: true,
          isReadOnly: true,
        },
        orderBy: {
          path: "asc",
        },
      },

      runtimeManifest: {
        select: {
          stack: true,
          allowedPackages: true,
        },
      },
    },
  });

  // Handle missing, draft and archived problems
  if (!problem) {
    throw new NotFoundError("Problem not found");
  }

  // Ensure the published problem has a runtime manifest
  if (!problem.runtimeManifest) {
    throw new Error("Published problem is missing its runtime manifest");
  }

  // Validate stored JSON against shared contracts
  const examples = problemExamplesSchema.parse(problem.examples);

  const runtimeManifest = publicRuntimeManifestSchema.parse(problem.runtimeManifest);

  // Explicitly construct the public response
  return {
    data: {
      number: problem.number,
      slug: problem.slug,
      title: problem.title,
      description: problem.description,
      difficulty: problem.difficulty,
      topics: problem.topics,
      constraints: problem.constraints,
      examples,

      starterFiles: problem.starterFiles.map((file) => ({
        path: file.path,
        content: file.content,
        isReadOnly: file.isReadOnly,
      })),

      runtimeManifest,
    },
  };
}
