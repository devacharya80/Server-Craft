import { Router } from "express";

import {
  listProblemsController,
  getProblemBySlugController,
} from "../controllers/problem.controller.js";

import { validate } from "../middlewares/validate.middleware.js";

import { setRouteName } from "../middlewares/request-logger.middleware.js";

import { problemListQuerySchema, problemSlugParamsSchema } from "../schema/problem.schema.js";

const router = Router();

router.get(
  "/",
  setRouteName("/problems"),
  validate("query", problemListQuerySchema),
  listProblemsController,
);

router.get(
  "/:slug",
  setRouteName("/problems/:slug"),
  validate("params", problemSlugParamsSchema),
  getProblemBySlugController,
);

export default router;
