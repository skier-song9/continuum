-- Composite foreign keys ensure related records cannot cross user boundaries,
-- even if a future code path omits an application-level ownership check.
alter table public.thoughts
  add constraint thoughts_id_user_id_unique unique (id, user_id);

alter table public.evidence
  add constraint evidence_id_user_id_unique unique (id, user_id);

alter table public.thought_revisions
  add constraint revisions_thought_owner_fk
  foreign key (thought_id, user_id)
  references public.thoughts (id, user_id) on delete cascade;

alter table public.thought_evidence
  add constraint thought_evidence_thought_owner_fk
  foreign key (thought_id, user_id)
  references public.thoughts (id, user_id) on delete cascade,
  add constraint thought_evidence_evidence_owner_fk
  foreign key (evidence_id, user_id)
  references public.evidence (id, user_id) on delete cascade;

alter table public.thought_connections
  add constraint connections_source_owner_fk
  foreign key (source_thought_id, user_id)
  references public.thoughts (id, user_id) on delete cascade,
  add constraint connections_target_owner_fk
  foreign key (target_thought_id, user_id)
  references public.thoughts (id, user_id) on delete cascade;

alter table public.timeline_events
  add constraint timeline_events_thought_owner_fk
  foreign key (thought_id, user_id)
  references public.thoughts (id, user_id) on delete cascade;

-- Evidence and connection changes are part of the thought's visible history.
create or replace function public.record_thought_evidence_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timeline_events
    (user_id, thought_id, event_type, reference_id, summary)
  values
    (new.user_id, new.thought_id, 'evidence_attached', new.evidence_id,
     'Evidence attached to thought');
  return new;
end;
$$;

create trigger thought_evidence_timeline_event
after insert on public.thought_evidence
for each row execute function public.record_thought_evidence_event();

create or replace function public.record_thought_connection_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.timeline_events
    (user_id, thought_id, event_type, reference_id, summary)
  values
    (new.user_id, new.source_thought_id, 'connection_created', new.id,
     'Connection created from this thought'),
    (new.user_id, new.target_thought_id, 'connection_created', new.id,
     'Connection created to this thought');
  return new;
end;
$$;

create trigger thought_connection_timeline_events
after insert on public.thought_connections
for each row execute function public.record_thought_connection_events();
