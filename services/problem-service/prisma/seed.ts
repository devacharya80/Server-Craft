import { logger } from "../src/logger.js";
import { prisma } from "../src/db.js";
import { seedProblem } from "./seed-problem.js";

import { problemSeedSchema, type ProblemSeedInput } from "./seed.schema.js";

import { crudProblem } from "./seed-data/problems.js";

const problemDefinitions: ProblemSeedInput[] = [crudProblem];

async function main(): Promise<void> {
  const problems = problemSeedSchema.array().parse(problemDefinitions);

  logger.info({ count: problems.length }, "Seeding problems");

  await prisma.$queryRaw`SELECT 1`;

  for (const problem of problems) {
    const savedProblem = await seedProblem(problem);

    logger.info({ slug: savedProblem.slug }, "Problem seeded");
  }

  logger.info("Seeding completed successfully");
}

try {
  await main();
} catch (error) {
  logger.error(
    { errorName: error instanceof Error ? error.name : "UnknownError" },
    "Problem seeding failed",
  );
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
