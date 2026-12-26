import { z } from "zod";

export const problemSlugParamsSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "Invalid problem slug",
  }),
});

export const problemIdParamsSchema = z.strictObject({
  id: z.uuid({
    message: "Invalid problem ID",
  }),
});

export const problemListQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
});

export type ProblemListQuery = z.infer<typeof problemListQuerySchema>;

export type ProblemSlugParams = z.infer<typeof problemSlugParamsSchema>;

export type ProblemIdParams = z.infer<typeof problemIdParamsSchema>;
