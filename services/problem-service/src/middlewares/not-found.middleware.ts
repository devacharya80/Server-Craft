import type { Request, Response, NextFunction } from "express";

import { NotFoundError } from "@servercraft/shared";

export function notFoundMiddleware(_req: Request, _res: Response, next: NextFunction): void {
  const notFoundError = new NotFoundError("Route not found");

  next(notFoundError);
}
