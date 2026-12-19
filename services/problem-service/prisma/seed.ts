import { prisma } from "../src/db.js";
import { seedProblem } from "./seed-problem.js";

import { problemSeedSchema, type ProblemSeedInput } from "./seed.schema.js";

import { crudProblem } from "./seed-data/problems.js";

const problemDefinitions: ProblemSeedInput[] = [crudProblem];

async function main(): Promise<void> {
  const problems = problemSeedSchema.array().parse(problemDefinitions);

  console.log(`Seeding ${problems.length} problem(s)...`);

  await prisma.$queryRaw`SELECT 1`;

  for (const problem of problems) {
    const savedProblem = await seedProblem(problem);

    console.log(`Seeded: ${savedProblem.slug}`);
  }

  console.log("Seeding completed successfully.");
}

try {
  await main();
} catch (error) {
  console.error("Problem seeding failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
