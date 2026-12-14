import express from "express";
import { prisma } from "./db.js";

const app = express();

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

export default app;
