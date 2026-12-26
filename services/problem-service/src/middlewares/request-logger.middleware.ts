import type { Request, Response, NextFunction } from "express";
import { performance } from "node:perf_hooks";

import { logger } from "../logger.js";

export function requestLoggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Record request start time
  const startTime = performance.now();

  // Retrieve the existing request ID
  const requestId: string = res.locals.requestId;

  // Log completed requests
  res.once("finish", () => {
    const durationMs = Number((performance.now() - startTime).toFixed(2));

    const logData = {
      requestId,
      method: req.method,
      route: res.locals.routeName ?? "unmatched",
      statusCode: res.statusCode,
      durationMs,
    };

    if (res.statusCode >= 500) {
      logger.error(logData, "HTTP request failed");
    } else if (res.statusCode >= 400) {
      logger.warn(logData, "HTTP client error");
    } else {
      logger.info(logData, "HTTP request completed");
    }
  });

  // Handle connections closed before the response finished
  res.once("close", () => {
    if (res.writableFinished) {
      return;
    }

    const durationMs = Number((performance.now() - startTime).toFixed(2));

    logger.warn(
      {
        requestId,
        method: req.method,
        route: res.locals.routeName ?? "unmatched",
        durationMs,
      },
      "HTTP connection closed before response completed",
    );
  });

  next();
}

export function setRouteName(routeName: string) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    res.locals.routeName = routeName;
    next();
  };
}
