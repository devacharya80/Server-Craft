import app from "./app.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { logger } from "./logger.js";

async function startServer(): Promise<void> {
  try {
    await prisma.$connect();

    await prisma.$queryRaw`SELECT 1`;

    logger.info("PostgreSQL connected successfully");

    const server = app.listen(config.port, config.host, (error?: Error) => {
      if (error) {
        logger.fatal(
          {
            errorName: error.name,
            errorCode: (error as NodeJS.ErrnoException).code,
          },
          "HTTP server failed to start",
        );

        void prisma.$disconnect().finally(() => {
          process.exit(1);
        });

        return;
      }

      logger.info(
        {
          host: config.host,
          port: config.port,
          environment: config.nodeEnv,
        },
        "Problem Service started",
      );
    });

    let isShuttingDown = false;

    function shutdown(signal: string): void {
      if (isShuttingDown) return;

      isShuttingDown = true;

      logger.info({ signal }, "Shutdown signal received");

      const timeout = setTimeout(() => {
        logger.fatal({ timeoutMs: 10000 }, "Graceful shutdown timed out");

        process.exit(1);
      }, 10000);

      server.close(async (error) => {
        try {
          if (error) throw error;

          await prisma.$disconnect();

          logger.info("PostgreSQL disconnected successfully");

          clearTimeout(timeout);

          process.exit(0);
        } catch (shutdownError) {
          logger.fatal(
            {
              errorName: shutdownError instanceof Error ? shutdownError.name : "UnknownError",
            },
            "Shutdown failed",
          );

          clearTimeout(timeout);

          process.exit(1);
        }
      });
    }

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    logger.fatal(
      {
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
      "Failed to start Problem Service",
    );

    await prisma.$disconnect().catch(() => undefined);

    process.exit(1);
  }
}

void startServer();
