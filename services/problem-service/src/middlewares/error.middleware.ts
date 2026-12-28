import type { Request, Response, NextFunction } from "express";

import { AppError, type ErrorResponse } from "@servercraft/shared";

import { logger } from "../logger.js";

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  const requestId: string = res.locals.requestId;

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

  logger.error(
    {
      requestId,
      errorName: error instanceof Error ? error.name : "UnknownError",
      statusCode: 500,
    },
    "Unexpected request error",
  );

  const response: ErrorResponse = {
    error: {
      code: "INTERNAL_ERROR",
      message: "Internal server error",
      requestId,
    },
  };

  res.status(500).json(response);
}
