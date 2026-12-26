import { Router } from "express";

import { listProblemsController } from "../controllers/problem.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { problemListQuerySchema } from "../schema/problem.schema.js";

const router = Router();

router.get("/", validate("query", problemListQuerySchema), listProblemsController);

export default router;
