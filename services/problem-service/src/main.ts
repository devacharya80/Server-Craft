import app from "./app.js";
import { config } from "./config.js";
import { prisma } from "./db.js";

async function startServer(): Promise<void> {
  try {
    await prisma.$connect();

    await prisma.$queryRaw`SELECT 1`;

    console.log("PostgreSQL connected successfully");

    const server = app.listen(config.port, config.host, (error?: Error) => {
      if (error) {
        console.error("HTTP server failed to start:", error);

        void prisma.$disconnect().finally(() => {
          process.exit(1);
        });

        return;
      }

      console.log(`Problem Service running at http://${config.host}:${config.port}`);
    });

    let isShuttingDown = false;

    function shutdown(signal: string): void {
      if (isShuttingDown) return;

      isShuttingDown = true;

      console.log(`${signal} received. Shutting down...`);

      const timeout = setTimeout(() => {
        console.error("Graceful shutdown timed out");
        process.exit(1);
      }, 10000);

      server.close(async (error) => {
        try {
          if (error) throw error;

          await prisma.$disconnect();

          console.log("PostgreSQL disconnected successfully");

          clearTimeout(timeout);
          process.exit(0);
        } catch (shutdownError) {
          console.error("Shutdown failed:", shutdownError);

          clearTimeout(timeout);
          process.exit(1);
        }
      });
    }

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start Problem Service:", error);

    await prisma.$disconnect().catch(() => undefined);

    process.exit(1);
  }
}

void startServer();
