-- Index composite ownership foreign keys and user-scoped access paths.
create index thought_revisions_thought_owner_idx on public.thought_revisions (thought_id, user_id);
create index thought_revisions_user_idx on public.thought_revisions (user_id);
create index thought_evidence_thought_owner_idx on public.thought_evidence (thought_id, user_id);
create index thought_evidence_evidence_owner_idx on public.thought_evidence (evidence_id, user_id);
create index thought_evidence_user_idx on public.thought_evidence (user_id);
create index thought_connections_source_owner_idx on public.thought_connections (source_thought_id, user_id);
create index thought_connections_target_owner_idx on public.thought_connections (target_thought_id, user_id);
create index thought_connections_user_idx on public.thought_connections (user_id);
create index timeline_events_thought_owner_idx on public.timeline_events (thought_id, user_id);
create index timeline_events_user_idx on public.timeline_events (user_id);
