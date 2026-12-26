import type { Difficulty } from "../generated/prisma/client.js";

import type { ProblemExamples, RuntimeManifest } from "@servercraft/shared";

// Problem listing

export type ProblemListItem = {
  number: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type ProblemListResponse = {
  data: ProblemListItem[];
  pagination: PaginationMeta;
};

// Problem details

export type StarterFileResponse = {
  path: string;
  content: string;
  isReadOnly: boolean;
};

export type PublicRuntimeManifest = Pick<RuntimeManifest, "stack" | "allowedPackages">;

export type ProblemDetail = ProblemListItem & {
  description: string;
  examples: ProblemExamples;
  constraints: string[];
  starterFiles: StarterFileResponse[];
  runtimeManifest: PublicRuntimeManifest;
};

export type ProblemDetailResponse = {
  data: ProblemDetail;
};
