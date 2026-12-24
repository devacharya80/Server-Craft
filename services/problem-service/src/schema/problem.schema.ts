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

export type ProblemSlugParams = z.infer<typeof problemSlugParamsSchema>;

export type ProblemIdParams = z.infer<typeof problemIdParamsSchema>;
