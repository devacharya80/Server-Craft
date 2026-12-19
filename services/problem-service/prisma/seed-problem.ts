import { isDeepStrictEqual } from "node:util";

import { prisma } from "../src/db.js";
import type { Prisma } from "../src/generated/prisma/client.js";

import { problemSeedSchema, type ProblemSeed } from "./seed.schema.js";

async function persistProblem(tx: Prisma.TransactionClient, problem: ProblemSeed) {
  const problemData = {
    title: problem.title,
    difficulty: problem.difficulty,
    description: problem.description,
    topics: problem.topics,
    constraints: problem.constraints,
    examples: problem.examples,
  };

  const existingProblem = await tx.problem.findUnique({
    where: {
      slug: problem.slug,
    },
  });

  if (!existingProblem) {
    return tx.problem.create({
      data: {
        slug: problem.slug,
        ...problemData,
        status: "DRAFT",
      },
    });
  }

  if (existingProblem.status === "ARCHIVED") {
    throw new Error(`Cannot seed archived problem: ${problem.slug}`);
  }

  const existingData = {
    title: existingProblem.title,
    difficulty: existingProblem.difficulty,
    description: existingProblem.description,
    topics: existingProblem.topics,
    constraints: existingProblem.constraints,
    examples: existingProblem.examples,
  };

  if (isDeepStrictEqual(existingData, problemData)) {
    return existingProblem;
  }

  return tx.problem.update({
    where: {
      id: existingProblem.id,
    },
    data: problemData,
  });
}

async function syncStarterFiles(
  tx: Prisma.TransactionClient,
  problemId: string,
  starterFiles: ProblemSeed["starterFiles"],
): Promise<void> {
  const existingFiles = await tx.starterFile.findMany({
    where: {
      problemId,
    },
  });

  const existingFilesByPath = new Map(existingFiles.map((file) => [file.path, file]));

  const incomingPaths = new Set(starterFiles.map((file) => file.path));

  for (const file of starterFiles) {
    const existingFile = existingFilesByPath.get(file.path);

    if (!existingFile) {
      await tx.starterFile.create({
        data: {
          problemId,
          ...file,
        },
      });

      continue;
    }

    const hasChanged =
      existingFile.content !== file.content || existingFile.isReadOnly !== file.isReadOnly;

    if (hasChanged) {
      await tx.starterFile.update({
        where: {
          id: existingFile.id,
        },
        data: {
          content: file.content,
          isReadOnly: file.isReadOnly,
        },
      });
    }
  }

  const obsoleteFileIds = existingFiles
    .filter((file) => !incomingPaths.has(file.path))
    .map((file) => file.id);

  if (obsoleteFileIds.length > 0) {
    await tx.starterFile.deleteMany({
      where: {
        problemId,
        id: {
          in: obsoleteFileIds,
        },
      },
    });
  }
}

async function syncRuntimeManifest(
  tx: Prisma.TransactionClient,
  problemId: string,
  manifest: ProblemSeed["runtimeManifest"],
): Promise<void> {
  const existingManifest = await tx.runtimeManifest.findUnique({
    where: {
      problemId: problemId,
    },
  });
  if (!existingManifest) {
    await tx.runtimeManifest.create({
      data: {
        ...manifest,
        problem: {
          connect: { id: problemId },
        },
      },
    });
    return;
  }
  const {
    id: _id,
    problemId: _problemId,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    ...existingConfig
  } = existingManifest;

  if (isDeepStrictEqual(existingConfig, manifest)) {
    return;
  }

  await tx.runtimeManifest.update({
    where: {
      problemId: problemId,
    },
    data: manifest,
  });
}

async function persistTestSuite(
  tx: Prisma.TransactionClient,
  problemId: string,
  testSuite: ProblemSeed["testSuite"],
  manifest: ProblemSeed["runtimeManifest"],
): Promise<void> {
  const existingTestSuite = await tx.testSuite.findFirst({
    where: {
      problemId,
    },
    orderBy: {
      version: "desc",
    },
  });

  if (
    existingTestSuite &&
    isDeepStrictEqual(existingTestSuite.testCases, testSuite) &&
    isDeepStrictEqual(existingTestSuite.runtimeSnapshot, manifest)
  ) {
    return;
  }

  const nextVersion = (existingTestSuite?.version ?? 0) + 1;

  await tx.testSuite.create({
    data: {
      problemId,
      version: nextVersion,
      testCases: testSuite,
      runtimeSnapshot: manifest,
    },
  });
}

export const seedProblem = async (input: unknown) => {
  const problem = problemSeedSchema.parse(input);
  return prisma.$transaction(
    async (tx) => {
      const savedProblem = await persistProblem(tx, problem);
      await syncStarterFiles(tx, savedProblem.id, problem.starterFiles);
      await syncRuntimeManifest(tx, savedProblem.id, problem.runtimeManifest);
      await persistTestSuite(tx, savedProblem.id, problem.testSuite, problem.runtimeManifest);
      if (savedProblem.status === "PUBLISHED") {
        return savedProblem;
      }
      return tx.problem.update({
        where: {
          id: savedProblem.id,
        },
        data: {
          status: "PUBLISHED",
        },
      });
    },
    { isolationLevel: "Serializable" },
  );
};
