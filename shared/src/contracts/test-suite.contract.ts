import { z } from "zod";
import { bodyMatcherSchema } from "./body-matcher.contract.js";
import { httpRequestSchema } from "./http.contract.js";

export const variableNameSchema = z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, {
  message: "Invalid variable name",
});

export const jsonPointerSchema = z.string().regex(/^(?:\/(?:[^~/]|~[01])*)*$/, {
  message: "Invalid JSON Pointer",
});

export const testExpectationSchema = z.strictObject({
  status: z.number().int().min(100).max(599),
  body: bodyMatcherSchema.optional(),
});

export const testCaseSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "Test ID must be a valid slug",
  }),
  name: z.string().trim().min(1),
  hint: z.string().trim().min(1).optional(),
  request: httpRequestSchema,
  expect: testExpectationSchema,
  save: z.record(variableNameSchema, jsonPointerSchema).optional(),
});

function collectVariables(value: unknown): string[] {
  if (typeof value === "string") {
    return Array.from(value.matchAll(/\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g), (match) => match[1]!);
  }

  if (Array.isArray(value)) {
    return value.flatMap(collectVariables);
  }

  if (value !== null && typeof value === "object") {
    return Object.values(value).flatMap(collectVariables);
  }

  return [];
}

export const testSuiteSchema = z
  .strictObject({
    contractVersion: z.literal(1),

    tests: z.array(testCaseSchema).min(1, {
      message: "A test suite must contain at least one test",
    }),
  })
  .superRefine((suite, ctx) => {
    const testIds = new Set<string>();
    const savedVariables = new Set<string>();

    for (const [index, test] of suite.tests.entries()) {
      // Reject duplicate test IDs.
      if (testIds.has(test.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["tests", index, "id"],
          message: `Duplicate test ID: ${test.id}`,
        });
      }

      testIds.add(test.id);

      // Validate variables used in the request path.
      const pathVariables = collectVariables(test.request.path);

      for (const variable of new Set(pathVariables)) {
        if (!savedVariables.has(variable)) {
          ctx.addIssue({
            code: "custom",
            path: ["tests", index, "request", "path"],
            message: `Variable "${variable}" must be saved by an earlier test`,
          });
        }
      }

      // Validate variables used in the request body.
      const bodyVariables = collectVariables(test.request.body);

      for (const variable of new Set(bodyVariables)) {
        if (!savedVariables.has(variable)) {
          ctx.addIssue({
            code: "custom",
            path: ["tests", index, "request", "body"],
            message: `Variable "${variable}" must be saved by an earlier test`,
          });
        }
      }

      // Register variables saved by the current test.
      for (const variable of Object.keys(test.save ?? {})) {
        if (savedVariables.has(variable)) {
          ctx.addIssue({
            code: "custom",
            path: ["tests", index, "save", variable],
            message: `Variable "${variable}" has already been defined`,
          });
        }

        savedVariables.add(variable);
      }
    }
  });

export type TestExpectation = z.infer<typeof testExpectationSchema>;
export type TestCase = z.infer<typeof testCaseSchema>;
export type TestSuite = z.infer<typeof testSuiteSchema>;
