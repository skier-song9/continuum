# Data Model

## Design goals
- Preserve thought history without making reads unnecessarily complex.
- Keep user ownership explicit.
- Distinguish current state from historical snapshots.
- Make evidence provenance inspectable.
- Support typed relationships without requiring a graph database.

## Entities

### users
Authentication identity. The implementation may delegate authentication to a managed provider, but application records must carry a stable user identifier.

### thoughts
- id: UUID primary key
- user_id: UUID, required
- title: text, required
- body: text, default empty
- kind: text (idea, question, hypothesis, observation, interpretation, decision)
- status: text (active, on_hold, resolved, archived)
- created_at, updated_at: timestamptz
- archived_at: nullable timestamptz

### thought_revisions
- id: UUID primary key
- thought_id and user_id: UUID, required
- revision_number: integer
- title and body: text
- change_note: nullable text
- created_at: timestamptz

Revision rows are immutable. A unique constraint on (thought_id, revision_number) prevents duplicate sequence numbers.

### evidence
- id: UUID primary key
- user_id: UUID, required
- description: text, required
- source_title and source_url: nullable text
- source_type: text (url, document, conversation, observation, other)
- captured_at and created_at: timestamptz

### thought_evidence
- thought_id: UUID
- evidence_id: UUID
- relationship: text (supports, challenges, context)
- interpretation: nullable text
- created_at: timestamptz

This join table allows one evidence item to be associated with multiple thoughts while preserving the user's interpretation for each association.

### thought_connections
- id: UUID primary key
- user_id: UUID, required
- source_thought_id and target_thought_id: UUID
- relationship: text (supports, challenges, refines, derives_from, related_to, duplicates)
- note: nullable text
- created_at: timestamptz

Connections are directed. The UI may present reciprocal context where appropriate, but storage must not silently create a second edge. Self-connections are invalid. Both endpoints must belong to the same user.

### timeline_events
- id: UUID primary key
- user_id and thought_id: UUID, required
- event_type: text (created, revised, evidence_attached, connection_created, status_changed)
- reference_id: nullable UUID
- summary: nullable text
- created_at: timestamptz

Timeline events are append-only and reference the relevant domain record where possible. They are a presentation-oriented event log, not a replacement for source tables.

## Integrity and authorization
- Every user-owned table includes user_id directly or enforces ownership through a parent relationship.
- Enable row-level security for user-owned records.
- Verify ownership of both thoughts before inserting a connection.
- Verify ownership of both thought and evidence before inserting a join.
- Never trust a client-supplied user_id; derive it from the authenticated session.
- Use transactions when a thought update, revision insert, and timeline event must succeed together.

## Revision strategy
On a meaningful title/body edit:
1. Read and lock the current thought row.
2. Compare normalized title/body with current values.
3. If unchanged, do not create a revision.
4. Insert the new saved state as revision N+1.
5. Update the thought.
6. Insert a timeline event.
7. Commit as one transaction.

Recommended convention: revision 1 is created at thought creation; subsequent meaningful edits create revision N+1. This makes revision history easy to render chronologically.

## Initial indexes
- thoughts (user_id, updated_at DESC)
- thoughts (user_id, status)
- thought_revisions (thought_id, revision_number DESC)
- evidence (user_id, created_at DESC)
- thought_evidence (thought_id, evidence_id)
- thought_connections (source_thought_id, created_at DESC)
- thought_connections (target_thought_id, created_at DESC)
- timeline_events (thought_id, created_at DESC)

## Open implementation decisions
Authentication provider and UUID mapping; PostgreSQL migration tool; full-text search strategy; whether event creation is implemented in application transactions or database triggers.

Start with PostgreSQL and conventional relational constraints. A graph database is not justified for this MVP.
