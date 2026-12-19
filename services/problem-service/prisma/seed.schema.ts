import { z } from "zod";

import { runtimeManifestSchema, testSuiteSchema, problemExamplesSchema } from "@servercraft/shared";

const starterFileSchema = z.strictObject({
  path: runtimeManifestSchema.shape.entryPoint,
  content: z.string(),
  isReadOnly: z.boolean().default(false),
});

export const problemSeedSchema = z
  .strictObject({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().trim().min(1),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
    topics: z.array(z.string().trim().min(1)).default([]),
    constraints: z.array(z.string().trim().min(1)).default([]),
    examples: problemExamplesSchema.min(1),
    starterFiles: z.array(starterFileSchema).min(1),
    description: z.string().trim().min(1),
    runtimeManifest: runtimeManifestSchema,
    testSuite: testSuiteSchema,
  })
  .superRefine((problem, ctx) => {
    const filePaths = new Set<string>();

    for (const [index, file] of problem.starterFiles.entries()) {
      if (filePaths.has(file.path)) {
        ctx.addIssue({
          code: "custom",
          path: ["starterFiles", index, "path"],
          message: `Duplicate starter file path: ${file.path}`,
        });
      }

      filePaths.add(file.path);
    }

    if (!filePaths.has(problem.runtimeManifest.entryPoint)) {
      ctx.addIssue({
        code: "custom",
        path: ["runtimeManifest", "entryPoint"],
        message: "Entry point must exist in the starter files",
      });
    }
  });

export type ProblemSeed = z.infer<typeof problemSeedSchema>;

export type ProblemSeedInput = z.input<typeof problemSeedSchema>;
