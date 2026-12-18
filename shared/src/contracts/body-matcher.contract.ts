import { z } from "zod";

export const typeMatcherSchema = z.strictObject({
  $type: z.enum(["string", "number", "boolean", "object", "array", "null"]),
});

export type TypeMatcher = z.infer<typeof typeMatcherSchema>;

export type BodyMatcher =
  string | number | boolean | null | TypeMatcher | BodyMatcher[] | { [key: string]: BodyMatcher };

export const bodyMatcherSchema: z.ZodType<BodyMatcher> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    typeMatcherSchema,
    z.array(bodyMatcherSchema),
    z.record(
      z.string().refine((key) => key !== "$type", {
        message: "$type is reserved for type matchers",
      }),
      bodyMatcherSchema,
    ),
  ]),
);
