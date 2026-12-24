import type { RequestHandler } from "express";
import type { ZodType } from "zod";

import { ValidationError, type ErrorDetail } from "@servercraft/shared";

export function validateParams<T>(schema: ZodType<T>): RequestHandler {
  return (req, res, next) => {
    // 1. Validate incoming route parameters
    const result = schema.safeParse(req.params);

    // 2. Handle validation failure
    if (!result.success) {
      const details: ErrorDetail[] = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "params",
        message: issue.message,
      }));

      const error = new ValidationError("Invalid request parameters", details);

      next(error);
      return;
    }

    // 3. Store validated parameters
    res.locals.validatedParams = result.data;

    // 4. Continue to the next middleware
    next();
  };
}
