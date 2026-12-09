# Local Development

## Requirements
- Node.js 20 or newer
- npm
- A Supabase project

## Setup
1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set the Supabase project URL and anon/publishable key.
4. Apply SQL migrations in `supabase/migrations/` using the Supabase CLI or SQL editor.
5. Start the app with `npm run dev`.

The app is currently a visual foundation. Authenticated thought CRUD is the next implementation milestone; do not treat the landing page as a working data interface yet.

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
