-- CreateEnum
CREATE TYPE "difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- CreateEnum
CREATE TYPE "problem_status" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "runtime" AS ENUM ('NODEJS');

-- CreateTable
CREATE TABLE "problems" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "difficulty" "difficulty" NOT NULL,
    "status" "problem_status" NOT NULL DEFAULT 'DRAFT',
    "topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT NOT NULL,
    "examples" JSONB NOT NULL,
    "constraints" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "problems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "starter_files" (
    "id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "path" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "is_read_only" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "starter_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "runtime_manifests" (
    "id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "stack" TEXT NOT NULL,
    "runtime" "runtime" NOT NULL,
    "runtime_version" TEXT NOT NULL,
    "framework" TEXT NOT NULL,
    "framework_version" TEXT NOT NULL,
    "allowed_packages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "entry_point" TEXT NOT NULL,
    "port" INTEGER NOT NULL,
    "startup_timeout_ms" INTEGER NOT NULL,
    "execution_timeout_ms" INTEGER NOT NULL,
    "memory_limit_mb" INTEGER NOT NULL,
    "cpu_limit" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "runtime_manifests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_suites" (
    "id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "test_cases" JSONB NOT NULL,
    "runtime_snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_suites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "problems_number_key" ON "problems"("number");

-- CreateIndex
CREATE UNIQUE INDEX "problems_slug_key" ON "problems"("slug");

-- CreateIndex
CREATE INDEX "problems_status_difficulty_idx" ON "problems"("status", "difficulty");

-- CreateIndex
CREATE UNIQUE INDEX "starter_files_problem_id_path_key" ON "starter_files"("problem_id", "path");

-- CreateIndex
CREATE UNIQUE INDEX "runtime_manifests_problem_id_key" ON "runtime_manifests"("problem_id");

-- CreateIndex
CREATE UNIQUE INDEX "test_suites_problem_id_version_key" ON "test_suites"("problem_id", "version");

-- AddForeignKey
ALTER TABLE "starter_files" ADD CONSTRAINT "starter_files_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runtime_manifests" ADD CONSTRAINT "runtime_manifests_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_suites" ADD CONSTRAINT "test_suites_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Validate test suite version
ALTER TABLE "problem"."test_suites"
ADD CONSTRAINT "test_suites_version_check"
CHECK ("version" >= 1);

-- Validate application port
ALTER TABLE "problem"."runtime_manifests"
ADD CONSTRAINT "runtime_manifests_port_check"
CHECK ("port" BETWEEN 1 AND 65535);

-- Validate startup timeout
ALTER TABLE "problem"."runtime_manifests"
ADD CONSTRAINT "runtime_manifests_startup_timeout_check"
CHECK ("startup_timeout_ms" > 0);

-- Validate execution timeout
ALTER TABLE "problem"."runtime_manifests"
ADD CONSTRAINT "runtime_manifests_execution_timeout_check"
CHECK ("execution_timeout_ms" > 0);

-- Validate memory limit
ALTER TABLE "problem"."runtime_manifests"
ADD CONSTRAINT "runtime_manifests_memory_limit_check"
CHECK ("memory_limit_mb" > 0);

-- Validate CPU limit
ALTER TABLE "problem"."runtime_manifests"
ADD CONSTRAINT "runtime_manifests_cpu_limit_check"
CHECK (
    "cpu_limit" > 0
    AND "cpu_limit" < 'Infinity'::double precision
);