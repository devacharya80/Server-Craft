import type { Request, Response } from "express";

import { listProblems } from "../services/problem.service.js";

import type { ProblemListQuery } from "../schema/problem.schema.js";
import type { ProblemListResponse } from "../types/problem.types.js";

type ProblemListLocals = {
  requestId: string;
  validatedQuery: ProblemListQuery;
};

export async function listProblemsController(
  _req: Request,
  res: Response<ProblemListResponse, ProblemListLocals>,
): Promise<void> {
  // 1. Retrieve validated query parameters
  const query = res.locals.validatedQuery;

  // 2. Retrieve problems from the service layer
  const result = await listProblems(query);

  // 3. Send the HTTP response
  res.status(200).json(result);
}
