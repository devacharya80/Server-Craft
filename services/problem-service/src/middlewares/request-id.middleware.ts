import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

// W3C traceparent v00: version-traceId-parentId-flags.
const traceParent = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/;

function readTraceId(header: string | undefined): string | undefined {
  const match = header && traceParent.exec(header);
  if (!match || match[1] === "0".repeat(32) || match[2] === "0".repeat(16)) {
    return undefined;
  }
  return match[1];
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = readTraceId(req.get("traceparent")) ?? randomUUID();
  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
