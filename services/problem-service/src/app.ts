import express from "express";
import { prisma } from "./db.js";

import { requestIdMiddleware } from "./middlewares/request-id.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { notFoundMiddleware } from "./middlewares/not-found.middleware.js";

import problemRoutes from "./routes/problem.routes.js";

const app = express();
app.use(requestIdMiddleware);

app.disable("x-powered-by");

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "problem-service",
  });
});

app.get("/ready", async (_req, res) => {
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

app.use("/problems", problemRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
