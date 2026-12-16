-- Create the development-only Prisma shadow database
CREATE DATABASE servercraft_problem_shadow
OWNER problem_svc;

-- Restrict access to the shadow database
REVOKE ALL ON DATABASE servercraft_problem_shadow
FROM PUBLIC;

-- Connect to the shadow database
\connect servercraft_problem_shadow

-- Create the Problem Service schema
CREATE SCHEMA problem AUTHORIZATION problem_svc;