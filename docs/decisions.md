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
