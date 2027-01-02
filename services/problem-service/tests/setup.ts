import { vi } from "vitest";

// Importing the real service logger would require production configuration.
vi.mock("../src/logger.js", () => ({
  logger: {
    trace: vi.fn(),
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    fatal: vi.fn(),
  },
}));

// Mock the service configuration
vi.mock("../src/config.js", () => ({
  config: {
    internalServiceSecret: "a".repeat(64),
  },
}));
