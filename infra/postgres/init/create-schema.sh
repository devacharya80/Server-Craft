#!/bin/bash

set -euo pipefail

echo "Initializing ServerCraft database..."

psql \
    -U "$POSTGRES_USER" \
    -d "$POSTGRES_DB" \
    -v ON_ERROR_STOP=1 \
    -v db_name="$POSTGRES_DB" \
    -v auth_password="$AUTH_DB_PASSWORD" \
    -v problem_password="$PROBLEM_DB_PASSWORD" \
    -v submission_password="$SUBMISSION_DB_PASSWORD" <<'SQL'

BEGIN;

-- 1. Create service roles
CREATE ROLE auth_svc WITH LOGIN PASSWORD :'auth_password';
CREATE ROLE problem_svc WITH LOGIN PASSWORD :'problem_password';
CREATE ROLE submission_svc WITH LOGIN PASSWORD :'submission_password';

-- 2. Create schemas and assign ownership
CREATE SCHEMA auth AUTHORIZATION auth_svc;
CREATE SCHEMA problem AUTHORIZATION problem_svc;
CREATE SCHEMA submission AUTHORIZATION submission_svc;

-- 3. Revoke default public permissions
REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON DATABASE :"db_name" FROM PUBLIC;

-- 4. Grant database connection permissions
GRANT CONNECT ON DATABASE :"db_name" TO auth_svc;
GRANT CONNECT ON DATABASE :"db_name" TO problem_svc;
GRANT CONNECT ON DATABASE :"db_name" TO submission_svc;

-- 5. Configure default search paths
ALTER ROLE auth_svc IN DATABASE :"db_name" SET search_path TO auth;
ALTER ROLE problem_svc IN DATABASE :"db_name" SET search_path TO problem;
ALTER ROLE submission_svc IN DATABASE :"db_name" SET search_path TO submission;

COMMIT;

SQL

echo "ServerCraft database initialization completed successfully."