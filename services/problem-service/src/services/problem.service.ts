import { ValidationError } from "@servercraft/shared";

import { prisma } from "../db.js";

import type { Prisma } from "../generated/prisma/client.js";
import type { ProblemListQuery } from "../schema/problem.schema.js";
import type { ProblemListResponse } from "../types/problem.types.js";

export async function listProblems(query: ProblemListQuery): Promise<ProblemListResponse> {
  // 1. Extract validated query parameters
  const { page, limit, difficulty } = query;

  // 2. Calculate pagination offset
  const skip = (page - 1) * limit;

  // 3. Prevent excessively large offsets
  if (!Number.isSafeInteger(skip) || skip > 2_147_483_647) {
    throw new ValidationError("Invalid query parameters", [
      {
        field: "page",
        message: "Requested page exceeds the supported pagination range",
      },
    ]);
  }

  // 4. Build the database filter
  const where: Prisma.ProblemWhereInput = {
    status: "PUBLISHED",
  };

  // 5. Apply optional difficulty filtering
  if (difficulty) {
    where.difficulty = difficulty;
  }

  // 6. Retrieve problems and total count using the same snapshot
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

  // 7. Calculate pagination metadata
  const totalPages = Math.ceil(total / limit);
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  // 8. Return the structured response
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
