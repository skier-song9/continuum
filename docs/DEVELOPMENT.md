# Local Development

## Requirements
- Node.js 20 or newer
- npm
- A Supabase project

## Setup
1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set the Supabase project URL and anon/publishable key, and set `NEXT_PUBLIC_SITE_URL` to the app origin.
4. Apply all four SQL migrations in `supabase/migrations/` in filename order using the Supabase CLI or SQL editor.
5. In Supabase Authentication URL Configuration, add the app origin to the allowed redirect URLs (for local development: `http://localhost:3000/auth/callback`).
6. Start the app with `npm run dev`.

## Current functionality
- Passwordless email sign-in using Supabase Auth.
- Create, search, filter, list, view, edit, and archive thoughts.
- Automatic immutable revision snapshots when thought content changes.
- Revision history and activity timeline on each thought.
- Evidence capture with source provenance and supports/challenges/context relationships.
- Typed links between thoughts, including supports, challenges, refines, derives-from, related-to, and duplicates.
- Atomic evidence creation and attachment through a database function.
- Row Level Security and database constraints for user-owned records.
- Append-only revision and activity history; authenticated clients cannot fabricate or rewrite history rows.

Evidence and connection workflows are implemented in the UI. They still require integration testing against a configured Supabase project.

## Validation
- `npm run lint`
- `npm run typecheck`
- `npm run build`

## Environment and security
- Never commit `.env.local`, service-role keys, database passwords, or access tokens.
- The browser may use only the public Supabase anon/publishable key.
- Use the server-side client for authenticated server operations.
- Enforce authorization with PostgreSQL Row Level Security; UI checks are not a security boundary.
- Keep production secrets in the deployment environment, not in Git.
