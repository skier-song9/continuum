-- Keep intellectual history append-only and prevent clients from
-- fabricating revision or activity records outside database triggers.
drop policy if exists "Users create their own revisions" on public.thought_revisions;
drop policy if exists "Users create their own timeline events" on public.timeline_events;

revoke insert, update, delete on public.thought_revisions from authenticated;
revoke insert, update, delete on public.timeline_events from authenticated;
grant select on public.thought_revisions to authenticated;
grant select on public.timeline_events to authenticated;

-- A single update can change both content and status. Record both events
-- rather than allowing the content branch to hide the status transition.
create or replace function public.record_thought_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_revision integer;
  content_changed boolean;
  status_changed boolean;
begin
  content_changed := new.title is distinct from old.title
    or new.body is distinct from old.body;
  status_changed := new.status is distinct from old.status;

  if content_changed then
    select coalesce(max(revision_number), 0) + 1
      into next_revision
      from public.thought_revisions
      where thought_id = old.id;

    insert into public.thought_revisions
      (thought_id, user_id, revision_number, title, body, change_note)
    values
      (new.id, new.user_id, next_revision, new.title, new.body, null);

    insert into public.timeline_events
      (user_id, thought_id, event_type, summary)
    values
      (new.user_id, new.id, 'revised', 'Thought content revised');
  end if;

  if status_changed then
    insert into public.timeline_events
      (user_id, thought_id, event_type, summary)
    values
      (new.user_id, new.id, 'status_changed',
       format('Status changed from %s to %s', old.status, new.status));
  end if;

  if content_changed or status_changed then
    new.updated_at := now();
  end if;

  return new;
end;
$$;
