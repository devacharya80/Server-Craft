import type { Difficulty } from "../generated/prisma/client.js";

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
