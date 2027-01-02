import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { INTERNAL_SERVICE_SECRET_HEADER, UnauthorizedError } from "@servercraft/shared";
import { config } from "../config.js";

function isValidSecret(receivedSecret: string, expectedSecret: string): boolean {
  const receivedSecretBuffer = Buffer.from(receivedSecret);
  const expectedSecretBuffer = Buffer.from(expectedSecret);

  if (receivedSecretBuffer.length !== expectedSecretBuffer.length) {
    return false;
  }

  return timingSafeEqual(receivedSecretBuffer, expectedSecretBuffer);
}

export const internalAuthMiddleware: RequestHandler = (req, _res, next): void => {
  const internalSecret = req.get(INTERNAL_SERVICE_SECRET_HEADER);

  if (!internalSecret || !isValidSecret(internalSecret, config.internalServiceSecret)) {
    next(new UnauthorizedError("Unauthorized"));
    return;
  }

  next();
};
