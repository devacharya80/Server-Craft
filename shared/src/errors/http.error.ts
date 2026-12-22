import { AppError } from "./app.error.js";
import type { ErrorDetail } from "../contracts/error.contract.js";

export class ValidationError extends AppError {
  constructor(message: string = "Validation Error", details?: ErrorDetail[]) {
    super(400, "VALIDATION_FAILED", message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = "Not Found", details?: ErrorDetail[]) {
    super(404, "NOT_FOUND", message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = "Authentication required", details?: ErrorDetail[]) {
    super(401, "UNAUTHORIZED", message, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = "Access denied", details?: ErrorDetail[]) {
    super(403, "FORBIDDEN", message, details);
  }
}

export class ConflictError extends AppError {
  constructor(message: string = "Resource conflict", details?: ErrorDetail[]) {
    super(409, "CONFLICT", message, details);
  }
}
