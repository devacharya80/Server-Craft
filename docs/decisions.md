# Architecture Decisions

This document records significant technical decisions made during the development of ServerCraft.

## ADR-001: Prisma ORM for Database Access

**Status:** Accepted

### Context

ServerCraft uses PostgreSQL as its primary relational database, with separate schemas for individual microservices.

### Decision

Use Prisma ORM with the PostgreSQL driver adapter (`@prisma/adapter-pg`) for Problem Service.

### Rationale

- Type-safe database operations.
- Schema-based data modelling.
- Built-in migration management.
- Improved developer productivity.
- Reduced boilerplate compared to raw SQL.

### Consequences

- Prisma Client must be generated before development, compilation and typechecking.
- Generated client files are excluded from version control.
- Database URLs must specify the appropriate PostgreSQL schema.
- Development migrations require appropriate shadow database configuration.

## ADR-002: Override Vulnerable Transitive Dependency

**Status:** Accepted — temporary

### Context

Prisma 7.10.1 introduces a vulnerable version of the `effect` package through `@prisma/config`.

### Decision

Override the transitive `effect` dependency to version `3.22.6` using npm overrides in the root `package.json`.

### Rationale

- Resolve the reported security vulnerability.
- Avoid upgrading to a prerelease major version of Prisma.
- Maintain compatibility with the current implementation.

### Consequences

- The override must be reviewed when upgrading Prisma.
- Remove the override once Prisma provides a compatible, patched dependency.
- Continue monitoring dependencies using `npm audit`.

## ADR-003: Localhost-Only Service Binding

**Status:** Accepted

### Decision

Microservices should bind to `127.0.0.1` by default during local development.

Containerized services can explicitly override their host configuration to `0.0.0.0`.

### Rationale

- Prevent unintended exposure to the local network.
- Maintain consistency with localhost-only infrastructure port mappings.
- Support configurable deployment environments.

## ADR-004: Problem schema and lifecycle

**Status:** Accepted

### Decisions

- Problem Service owns the `problems`, `starter_files`, `runtime_manifests` and `test_suites` tables.
- Problems follow the DRAFT, PUBLISHED and ARCHIVED lifecycle.
- Problems are archived rather than hard-deleted.
- Only published problems are publicly discoverable and accept new submissions.
- PostgreSQL tables, columns and enum types follow snake_case naming conventions.
- Prisma and TypeScript properties follow camelCase naming conventions.
- Public problem queries use explicit field selection to prevent hidden test case exposure.
- Database CHECK constraints enforce positive execution limits, valid ports and positive test suite versions.

## ADR-005: Versioned test suites and runtime manifests

**Status:** Accepted

### Decisions

- Each problem has one current runtime manifest and may have multiple test suite versions.
- The highest test suite version is used for new submissions.
- Test suite rollback creates a new version using the previous configuration.
- Test suites are immutable at the application level.
- Submission Service records the exact test suite ID used for evaluation.
- Runner Service reads the selected test suite's runtime snapshot instead of the live runtime manifest.
- Runtime stack identifiers resolve to trusted, versioned execution environments.
- Allowed packages are stored as a string array. Exact dependency versions are maintained by the runtime environment.
- Shared Zod contracts validate runtime configurations, examples and hidden test cases.

### Limitations

Test suite immutability is enforced by application logic rather than database triggers.

Complete execution reproducibility also requires immutable runtime images, preserved submission files and compatible evaluation logic.

## ADR-006: Prisma migrations and shadow database

**Status:** Accepted

### Decisions

- Problem Service uses a dedicated development shadow database named `servercraft_problem_shadow`.
- The shadow database is owned by `problem_svc`.
- Service roles are not granted global CREATEDB privileges.
- PostgreSQL initialization scripts automatically provision the shadow database.
- Initialization scripts use numeric prefixes to guarantee dependency ordering.
- `01-create-schema.sh` creates service roles, schemas and permissions.
- `02-create-problem-shadow.sql` creates the shadow database after service roles exist.
- Development migrations use `prisma migrate dev`.
- Deployment environments use
