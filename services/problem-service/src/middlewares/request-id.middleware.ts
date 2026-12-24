import { randomUUID } from "node:crypto";

import type { Request, Response, NextFunction } from "express";

export function requestIdMiddleware(_req: Request, res: Response, next: NextFunction): void {
  // 1. Generate a request ID
  const requestId: string = randomUUID();

  // 2. Store it in res.locals
  res.locals.requestId = requestId;

  // 3. Set the response header
  res.setHeader("X-Request-Id", requestId);

  // 4. Continue to the next middleware
  next();
}
