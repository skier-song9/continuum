# ADR 0001: Initial Application Stack

- Status: Accepted
- Date: 2026-12-09

## Context
The first release needs a small, secure web application for individual thought capture and history. The project should avoid premature infrastructure complexity and remain deployable outside a single hosting provider.

## Decision
- **Application:** Next.js App Router with React and TypeScript.
- **Database:** PostgreSQL managed through Supabase.
- **Authentication:** Supabase Auth.
- **Database access:** Supabase client with server-side session handling; authorization enforced by PostgreSQL Row Level Security.
- **Schema management:** SQL migrations committed to the repository.
- **Styling:** Plain CSS initially; add a component system only when repeated UI patterns justify it.
- **Deployment:** Keep the app container/deployment portable. Select the production host after the private-alpha requirements are clearer.

## Rationale
This combination provides a productive full-stack TypeScript environment and managed identity/database services. PostgreSQL is a strong fit for the relational MVP; a graph database is unnecessary. Keeping migrations and authorization policies in source control preserves visibility and portability.

## Consequences
- Supabase project configuration is required for authenticated data access.
- Secrets must remain outside the repository.
- Every user-owned table must have Row Level Security policies.
- Server-side code must use the authenticated session and must not expose service-role credentials.
- Avoid provider-specific features unless they materially reduce complexity.
- Revisit the hosting decision before production deployment, especially if existing infrastructure requirements favor Naver Cloud Platform.
