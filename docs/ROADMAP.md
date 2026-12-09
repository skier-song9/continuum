# Roadmap

## Milestone 0 — Foundation
- [x] Create private repository.
- [x] Establish product vision and MVP scope.
- [x] Draft domain model and roadmap.
- [ ] Choose application stack and deployment target.
- [ ] Add architecture decision record for stack and persistence.
- [ ] Add CI, formatting, linting, and test baseline.

## Milestone 1 — Thought CRUD
- [ ] Create application skeleton.
- [ ] Implement authentication and user identity.
- [ ] Create database schema and migrations.
- [ ] Implement thought create/list/detail/update/archive.
- [ ] Add ownership and validation tests.

## Milestone 2 — History and evidence
- [ ] Implement immutable thought revisions.
- [ ] Implement evidence records and thought-evidence associations.
- [ ] Emit timeline events transactionally.
- [ ] Render thought timeline.
- [ ] Test revision ordering and evidence ownership.

## Milestone 3 — Connections and retrieval
- [ ] Implement typed thought connections.
- [ ] Add thought search and filters.
- [ ] Render connected thoughts in detail view.
- [ ] Test self-link and cross-user connection rejection.

## Milestone 4 — Private alpha
- [ ] Add export of user data.
- [ ] Add empty, loading, and error states.
- [ ] Review accessibility and responsive behavior.
- [ ] Deploy a private alpha.
- [ ] Conduct usability sessions and record findings.

## Decision gates
Do not expand into AI-assisted extraction, automatic ingestion, graph visualization, or collaboration until the core timeline workflow has been used successfully by real testers.

## Near-term priority
Build one vertical slice end to end: create thought → revise thought → inspect revision history. This validates the most distinctive product promise before adding secondary concepts.
