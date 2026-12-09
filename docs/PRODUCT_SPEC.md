# Product Specification: Thought Timeline

## 1. Summary
Thought Timeline is the first end-to-end feature in Continuum. It lets a user create a thought, attach evidence, connect related thoughts, revise the thought, and inspect its history.

## 2. Primary user stories
- Capture a thought without choosing a complicated taxonomy.
- Distinguish a question, hypothesis, observation, interpretation, and decision.
- Attach a source or evidence item and explain what it supports or challenges.
- Connect two thoughts and state how they relate.
- Revise a thought without losing previous content.
- Inspect a timeline that explains the evolution of a thought.
- Search for a thought by its text.

## 3. Core concepts
**Thought:** A durable intellectual object with title, current body, type, status, timestamps, and revision history.

**Evidence:** A supporting artifact or observation. Evidence includes a description, optional source URL, source label, and the user's interpretation. Evidence must not be silently treated as proof.

**Connection:** A typed relationship between two thoughts. Initial types: supports, challenges, refines, derives_from, related_to, duplicates.

**Revision:** An immutable snapshot of a thought's meaningful content at a point in time, with a reason for change where supplied.

**Timeline event:** A user-meaningful event such as thought creation, revision, evidence attachment, or connection creation. Avoid treating every low-level field update as meaningful.

## 4. MVP screens
### Thought list
- Search thoughts.
- Filter by type and status.
- Sort by recently updated or created.
- Show title, type, status, and updated date.

### Thought detail
- Title and current content.
- Type and status.
- Evidence list.
- Connected thoughts.
- Timeline of meaningful events.
- Edit action that creates a revision when content changes.

### Capture
- Minimal title/content entry.
- Type selected explicitly by user; do not infer silently.
- Evidence can be added after creation.

## 5. Functional requirements
1. Create, read, update, and archive thoughts.
2. Preserve prior content when title or body changes.
3. Record evidence with source metadata and user interpretation.
4. Create and remove connections, preventing self-links.
5. Display a chronological timeline for a thought.
6. Search thought titles and bodies.
7. Validate ownership on every read and write.
8. Provide a user-data export path before public launch.

## 6. Non-functional requirements
- Private by default.
- Server-side authorization on every user-owned resource.
- Database migrations committed to version control.
- UTC timestamps stored consistently.
- No secrets committed to the repository.
- Tests for revision creation, ownership isolation, and connection constraints.
- Accessible keyboard navigation and semantic controls.

## 7. Out of scope
Multi-user collaboration, AI-generated thought extraction, automatic web crawling or email ingestion, graph visualization, native mobile apps, billing and subscriptions.

## 8. Acceptance criteria
A user can create a thought, attach an evidence item, connect a second thought, revise the first thought, and inspect a timeline showing all those events in the correct order. A different user cannot access those records.

## 9. Open product questions
- Rich text or plain text/Markdown?
- Should evidence be reusable across thoughts?
- Should a connection have its own note and evidence?
- Revisions on every save or only when content changes?
- How should deletion interact with historical references?

Initial implementation should favor plain text/Markdown, immutable revisions on meaningful content changes, and soft archival rather than destructive deletion.
