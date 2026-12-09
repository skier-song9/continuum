# Local Development

## Requirements
- Node.js 20 or newer
- npm
- A Supabase project

## Setup
1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set the Supabase project URL and anon/publishable key, and set `NEXT_PUBLIC_SITE_URL` to the app origin.
4. Apply SQL migrations in `supabase/migrations/` using the Supabase CLI or SQL editor.
5. In Supabase Authentication URL Configuration, add the app origin to the allowed redirect URLs (for local development: `http://localhost:3000/auth/callback`).
6. Start the app with `npm run dev`.

## Current functionality
- Passwordless email sign-in using Supabase Auth.
- Create, list, view, edit, and archive thoughts.
- Automatic immutable revision snapshots when thought content changes.
- Revision timeline on each thought.
- Row Level Security and database constraints for user-owned records.

Evidence capture and typed thought connections are represented in the database schema but do not yet have UI workflows.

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
