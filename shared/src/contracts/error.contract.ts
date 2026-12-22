import { z } from "zod";

export const errorCodeSchema = z.enum([
  "VALIDATION_FAILED",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "UPSTREAM_UNAVAILABLE",
]);

export const errorDetailSchema = z.strictObject({
  field: z.string().trim().min(1),
  message: z.string().trim().min(1),
});

export const errorResponseSchema = z.strictObject({
  error: z.strictObject({
    code: errorCodeSchema,
    message: z.string().trim().min(1),
    details: z.array(errorDetailSchema).optional(),
    requestId: z.string().trim().min(1),
  }),
});

export type ErrorCode = z.infer<typeof errorCodeSchema>;

export type ErrorDetail = z.infer<typeof errorDetailSchema>;

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
