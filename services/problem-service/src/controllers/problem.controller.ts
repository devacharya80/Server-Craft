import type { Request, Response } from "express";

import { getProblemBySlug, listProblems } from "../services/problem.service.js";

import type { ProblemListQuery, ProblemSlugParams } from "../schema/problem.schema.js";
import type { ProblemDetailResponse, ProblemListResponse } from "../types/problem.types.js";

type ProblemListLocals = {
  requestId: string;
  validatedQuery: ProblemListQuery;
};

type ProblemDetailLocals = {
  requestId: string;
  validatedParams: ProblemSlugParams;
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

export async function getProblemBySlugController(
  _req: Request,
  res: Response<ProblemDetailResponse, ProblemDetailLocals>,
): Promise<void> {
  const { slug } = res.locals.validatedParams;
  const result = await getProblemBySlug(slug);
  res.status(200).json(result);
}
