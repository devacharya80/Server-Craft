import { describe, expect, it } from "vitest";
import { createLogger, type LogLevel } from "../src/observability/logger.js";

function captureLogs(level: LogLevel = "info") {
  const lines: string[] = [];
  const logger = createLogger("problem-service", level, {
    write(line) {
      lines.push(line);
    },
  });
  return { lines, logger };
}

describe("shared logger", () => {
  it("writes JSON with the service, request ID and configured severity", () => {
    const { lines, logger } = captureLogs("warn");
    logger.info("filtered");
    logger.warn({ requestId: "req-123" }, "Request rejected");

    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0]!)).toMatchObject({
      service: "problem-service",
      requestId: "req-123",
      level: 40,
      msg: "Request rejected",
      time: expect.any(String),
    });
  });

  it("redacts credentials, connection strings and private headers in serialized JSON", () => {
    const { lines, logger } = captureLogs();
    const secret = "private-value";
    const url = "postgresql://user:private-value@localhost/db";
    logger.info({
      password: secret,
      databaseUrl: url,
      PROBLEM_SHADOW_DATABASE_URL: url,
      config: { databaseUrl: url, internalServiceSecret: secret, connectionString: url },
      session: { accessToken: secret, refreshToken: secret },
      headers: { "x-internal-service-secret": secret },
      req: {
        headers: { authorization: secret, cookie: secret, "x-internal-service-secret": secret },
      },
      res: { headers: { "set-cookie": secret } },
    });

    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain(secret);
    expect(lines[0]).not.toContain("postgresql://");
    expect(JSON.parse(lines[0]!)).toMatchObject({
      databaseUrl: "[REDACTED]",
      req: { headers: { "x-internal-service-secret": "[REDACTED]" } },
    });
  });
});
