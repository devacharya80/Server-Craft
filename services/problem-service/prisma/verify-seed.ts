import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";

import { prisma } from "../src/db.js";
import { seedProblem } from "./seed-problem.js";
import { crudProblem } from "./seed-data/problems.js";

async function getSnapshot(slug: string) {
  return prisma.problem.findUniqueOrThrow({
    where: {
      slug,
    },
    include: {
      starterFiles: {
        orderBy: {
          path: "asc",
        },
      },
      runtimeManifest: true,
      testSuites: {
        orderBy: {
          version: "asc",
        },
      },
    },
  });
}

const probeSlug = `seed-verification-${randomUUID()}`;

const probeProblem = {
  ...crudProblem,
  slug: probeSlug,
};

try {
  // Test 1: Verify real problem idempotency.

  const before = await getSnapshot(crudProblem.slug);

  await seedProblem(crudProblem);

  const after = await getSnapshot(crudProblem.slug);

  assert.deepStrictEqual(after, before);

  console.log("PASS: Identical seed changes nothing");

  // Create a temporary problem for destructive verification.

  await seedProblem(probeProblem);

  const original = await getSnapshot(probeSlug);

  assert.equal(original.testSuites.length, 1);

  // Test 2: Modify the test suite.

  const modifiedProblem = {
    ...probeProblem,
    testSuite: {
      ...probeProblem.testSuite,
      tests: probeProblem.testSuite.tests.map((test, index) =>
        index === 0
          ? {
              ...test,
              hint: "Updated verification hint.",
            }
          : test,
      ),
    },
  };

  await seedProblem(modifiedProblem);

  const versioned = await getSnapshot(probeSlug);

  assert.equal(versioned.testSuites.length, 2);
  assert.equal(versioned.testSuites[1]?.version, 2);

  assert.deepStrictEqual(versioned.testSuites[0], original.testSuites[0]);

  console.log("PASS: Changed tests create a new immutable version");

  // Test 3: Verify the modified seed is also idempotent.

  await seedProblem(modifiedProblem);

  assert.deepStrictEqual(await getSnapshot(probeSlug), versioned);

  console.log("PASS: Repeated modified seed creates no new version");

  // Test 4: Modify the runtime manifest.

  const modifiedRuntimeProblem = {
    ...modifiedProblem,
    runtimeManifest: {
      ...modifiedProblem.runtimeManifest,
      memoryLimitMb: 256,
    },
  };

  await seedProblem(modifiedRuntimeProblem);

  const runtimeVersioned = await getSnapshot(probeSlug);

  assert.equal(runtimeVersioned.testSuites.length, 3);
  assert.equal(runtimeVersioned.testSuites[2]?.version, 3);

  assert.deepStrictEqual(runtimeVersioned.testSuites.slice(0, 2), versioned.testSuites);

  console.log("PASS: Runtime changes create a new suite version");

  // Test 5: Invalid HTTP method.

  const invalidProblem = {
    ...modifiedRuntimeProblem,
    title: "This title must not be saved",
    testSuite: {
      ...modifiedRuntimeProblem.testSuite,
      tests: modifiedRuntimeProblem.testSuite.tests.map((test, index) =>
        index === 0
          ? {
              ...test,
              request: {
                ...test.request,
                method: "INVALID",
              },
            }
          : test,
      ),
    },
  };

  await assert.rejects(() => seedProblem(invalidProblem), ZodError);

  assert.deepStrictEqual(await getSnapshot(probeSlug), runtimeVersioned);

  console.log("PASS: Invalid definition writes nothing");

  // Test 6: Force a database failure.

  const brokenProblem = {
    ...modifiedRuntimeProblem,
    title: "This update must be rolled back",
    starterFiles: modifiedRuntimeProblem.starterFiles.map((file) => ({
      ...file,
      content: `${file.content}\u0000`,
    })),
  };

  await assert.rejects(() => seedProblem(brokenProblem));

  assert.deepStrictEqual(await getSnapshot(probeSlug), runtimeVersioned);

  console.log("PASS: Failed database operation rolls back changes");

  console.log("All seed verification checks passed.");
} catch (error) {
  console.error("Seed verification failed:", error);
  process.exitCode = 1;
} finally {
  try {
    // Clean up only the temporary verification problem.

    await prisma.$transaction(async (tx) => {
      const probe = await tx.problem.findUnique({
        where: {
          slug: probeSlug,
        },
      });

      if (!probe) return;

      await tx.testSuite.deleteMany({
        where: {
          problemId: probe.id,
        },
      });

      await tx.problem.delete({
        where: {
          id: probe.id,
        },
      });
    });
  } finally {
    await prisma.$disconnect();
  }
}
