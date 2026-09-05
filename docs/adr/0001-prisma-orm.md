# ADR-0001: Use Prisma for Database Migrations and ORM

## Metadata

| Field | Value |
|---|---|
| Status | Accepted |
| Date | 2026-08-18 |
| Authors | AI |
| Affects | apps/api |

## 1. Context

The project requires a tool to handle PostgreSQL schema migrations and database access for the product catalog module. The team is using TypeScript and Node.js. A decision was needed between tools like Knex, Drizzle, and Prisma to ensure rapid scaffolding and type safety.

## 2. Decision

We will use Prisma as our ORM and migration tool.

## 3. Alternatives Considered

- Drizzle ORM: Extremely performant and close to SQL, but requires more manual type management and verbose schema definition compared to Prisma's DSL. Rejected to optimize for rapid development velocity and automatic type generation.
- Knex.js: Solid query builder but lacks native strong typing for returns and requires separate migration definitions. Rejected in favor of Prisma's integrated schema and client generation.

## 4. Consequences

**Positive:**
- Automatic generation of TypeScript types from a single `schema.prisma` file.
- Built-in migration tool (`prisma migrate dev`).
- Intuitive nested writes and queries for related models (Product -> Variants).

**Negative:**
- Abstracted SQL means some complex or performance-critical queries might require raw SQL bypasses.
- Prisma engine adds a slight memory overhead compared to lighter options.

**Follow-up:**
- Set up Prisma schema for the Product Catalog module.

## 5. Compliance

Enforced via `schema.prisma` being the sole source of truth for database schema. CI should verify that `prisma migrate status` shows no pending migrations.

## 6. Related

- `architecture_parameters.yaml` keys updated: `database_orm`
- Spec docs updated: none
- Prior ADRs this supersedes: none

---
End of ADR-0001.
