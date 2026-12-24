import type { Request, Response, NextFunction } from "express";

import { AppError, type ErrorResponse } from "@servercraft/shared";

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  // 1. Prevent sending a response twice
  if (res.headersSent) {
    next(error);
    return;
  }

  // 2. Retrieve the request ID
  const requestId: string = res.locals.requestId;

  // 3. Handle expected application errors
  if (error instanceof AppError && error.isExpected) {
    const response: ErrorResponse = {
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
        requestId,
      },
    };

    res.status(error.statusCode).json(response);
    return;
  }

  // 4. Log unexpected errors
  console.error("Unexpected error", {
    requestId,
    name: error instanceof Error ? error.name : "UnknownError",
  });

  // 5. Handle unexpected errors
  const response: ErrorResponse = {
    error: {
      code: "INTERNAL_ERROR",
      message: "Internal server error",
      requestId,
    },
  };

  res.status(500).json(response);
}
