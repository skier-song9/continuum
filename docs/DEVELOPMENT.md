# Local Development

## Requirements
- Node.js 20 or newer
- npm
- Access to the Continuum Supabase project

## Setup
1. Clone the repository and check out `feat/app-foundation`.
2. Install dependencies: `npm install`.
3. Copy `.env.example` to `.env.local`. The example file is preconfigured with the Continuum project URL, its public publishable key, and `http://localhost:3000`.
4. In Supabase Dashboard, open **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:3000`.
   - Add `http://localhost:3000/auth/callback` to **Redirect URLs**.
5. Confirm **Authentication → Providers → Email** is enabled.
6. Start the app with `npm run dev` and open [http://localhost:3000](http://localhost:3000).

The six ordered SQL migrations in `supabase/migrations/` are already applied to the connected hosted project. Do not reapply them manually to that project. They are retained in the repository for reproducible setup and CI testing.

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

## Validation
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `bash scripts/test-db.sh` (requires a disposable local PostgreSQL database)

## Environment and security
- Never commit `.env.local`, service-role keys, database passwords, or access tokens.
- The browser and server-side application clients use only the public Supabase publishable key.
- Use the server-side client for authenticated server operations.
- Enforce authorization with PostgreSQL Row Level Security; UI checks are not a security boundary.
- Keep production secrets in the deployment environment, not in Git.
