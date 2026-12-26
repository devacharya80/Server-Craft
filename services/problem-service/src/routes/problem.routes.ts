import { Router } from "express";

import {
  listProblemsController,
  getProblemBySlugController,
} from "../controllers/problem.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { problemListQuerySchema, problemSlugParamsSchema } from "../schema/problem.schema.js";

const router = Router();

router.get("/", validate("query", problemListQuerySchema), listProblemsController);

router.get("/:slug", validate("params", problemSlugParamsSchema), getProblemBySlugController);

export default router;
