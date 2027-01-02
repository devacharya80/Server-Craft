import express from "express";

import { prisma } from "./db.js";

import { requestIdMiddleware } from "./middlewares/request-id.middleware.js";

import { requestLoggerMiddleware, setRouteName } from "./middlewares/request-logger.middleware.js";

import { notFoundMiddleware } from "./middlewares/not-found.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { internalAuthMiddleware } from "./middlewares/internal-auth-middleware.js";

import problemRoutes from "./routes/problem.routes.js";

const app = express();

app.disable("x-powered-by");

// Global middleware
app.use(requestIdMiddleware);
app.use(requestLoggerMiddleware);

// Health endpoint
app.get("/health", setRouteName("/health"), (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "problem-service",
  });
});

// Readiness endpoint
app.get("/ready", setRouteName("/ready"), async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "ready",
      service: "problem-service",
    });
  } catch {
    res.status(503).json({
      status: "not ready",
      service: "problem-service",
    });
  }
});

// Public problem routes
app.use("/problems", problemRoutes);
app.use("/internal", internalAuthMiddleware);

// Error handling
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
