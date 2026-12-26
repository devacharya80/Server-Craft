import type { RequestHandler } from "express";
import type { ZodType } from "zod";

import { ValidationError, type ErrorDetail } from "@servercraft/shared";

type ValidationSource = "params" | "query" | "body";

const validatedKeys = {
  params: "validatedParams",
  query: "validatedQuery",
  body: "validatedBody",
} as const;

const validationMessages = {
  params: "Invalid request parameters",
  query: "Invalid query parameters",
  body: "Invalid request body",
} as const;

export function validate<T>(source: ValidationSource, schema: ZodType<T>): RequestHandler {
  return (req, res, next) => {
    // 1. Validate using req[source]
    const result = schema.safeParse(req[source]);
    // 2. Handle validation failure
    //    Map issues into ErrorDetail[]
    //    Use source as the fallback field
    //    Forward a ValidationError
    if (!result.success) {
      const details: ErrorDetail[] = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));
      const error = new ValidationError(validationMessages[source], details);
      next(error);
      return;
    }

    // 3. Store validated data
    res.locals[validatedKeys[source]] = result.data;

    // 4. Call next()
    next();
  };
}
