import { z } from "zod";
import { httpRequestSchema } from "./http.contract.js";

export const exampleResponseSchema = z.strictObject({
  status: z.number().int().min(100).max(599),

  headers: z.record(z.string(), z.string()).optional(),

  body: z.json().optional(),
});

export const problemExampleSchema = z.strictObject({
  title: z.string().trim().min(1),

  request: httpRequestSchema,

  response: exampleResponseSchema,

  explanation: z.string().trim().min(1).optional(),
});

export const problemExamplesSchema = z.array(problemExampleSchema);

export type ExampleResponse = z.infer<typeof exampleResponseSchema>;

export type ProblemExample = z.infer<typeof problemExampleSchema>;

export type ProblemExamples = z.infer<typeof problemExamplesSchema>;
