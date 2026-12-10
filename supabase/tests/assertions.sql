\set ON_ERROR_STOP on
begin;

insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');

-- Supabase normally grants these table privileges when the project schema is
-- initialized. Recreate those grants here, then verify migration 004 revokes
-- direct history writes.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke insert, update, delete on public.thought_revisions from authenticated;
revoke insert, update, delete on public.timeline_events from authenticated;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

-- Create a thought and verify initial history.
insert into public.thoughts (id, user_id, title, body, kind)
values (
  '10000000-0000-4000-8000-000000000001',
  auth.uid(),
  'Initial test thought',
  'Initial body',
  'idea'
);

do $$
declare
  revision_count integer;
  created_count integer;
begin
  select count(*) into revision_count
    from public.thought_revisions
    where thought_id = '10000000-0000-4000-8000-000000000001';
  select count(*) into created_count
    from public.timeline_events
    where thought_id = '10000000-0000-4000-8000-000000000001'
      and event_type = 'created';
  if revision_count <> 1 then raise exception 'Expected revision 1 after thought creation'; end if;
  if created_count <> 1 then raise exception 'Expected one creation event'; end if;
end;
$$;

-- A no-op update must not create a revision.
update public.thoughts
set title = title
where id = '10000000-0000-4000-8000-000000000001';

-- A combined content and status change must create both history events.
update public.thoughts
set title = 'Revised test thought',
    body = 'Updated body',
    status = 'resolved'
where id = '10000000-0000-4000-8000-000000000001';

do $$
declare
  revision_count integer;
  revised_count integer;
  status_count integer;
begin
  select count(*) into revision_count
    from public.thought_revisions
    where thought_id = '10000000-0000-4000-8000-000000000001';
  select count(*) into revised_count
    from public.timeline_events
    where thought_id = '10000000-0000-4000-8000-000000000001'
      and event_type = 'revised';
  select count(*) into status_count
    from public.timeline_events
    where thought_id = '10000000-0000-4000-8000-000000000001'
      and event_type = 'status_changed';
  if revision_count <> 2 then raise exception 'Expected exactly two revisions after one meaningful edit'; end if;
  if revised_count <> 1 then raise exception 'Expected one revision timeline event'; end if;
  if status_count <> 1 then raise exception 'Expected status change event alongside content revision'; end if;
end;
$$;

-- Evidence creation and association must be atomic and produce an event.
select public.add_evidence_to_thought(
  '10000000-0000-4000-8000-000000000001',
  'A reproducible test observation.',
  'Test source',
  'https://example.com/source',
  'url',
  'supports',
  'This supports the current interpretation.'
);

do $$
declare
  evidence_count integer;
  event_count integer;
begin
  select count(*) into evidence_count
    from public.thought_evidence
    where thought_id = '10000000-0000-4000-8000-000000000001'
      and relationship = 'supports';
  select count(*) into event_count
    from public.timeline_events
    where thought_id = '10000000-0000-4000-8000-000000000001'
      and event_type = 'evidence_attached';
  if evidence_count <> 1 then raise exception 'Expected evidence association'; end if;
  if event_count <> 1 then raise exception 'Expected evidence timeline event'; end if;
end;
$$;

-- Create a second thought and connect the pair.
insert into public.thoughts (id, user_id, title, body, kind)
values (
  '10000000-0000-4000-8000-000000000002',
  auth.uid(),
  'Connected test thought',
  'Related body',
  'question'
);

insert into public.thought_connections
  (user_id, source_thought_id, target_thought_id, relationship, note)
values
  (auth.uid(),
   '10000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000002',
   'refines',
   'The second thought narrows the first.');

-- Self-connections must fail at the database layer.
do $$
begin
  begin
    insert into public.thought_connections
      (user_id, source_thought_id, target_thought_id, relationship)
    values
      (auth.uid(),
       '10000000-0000-4000-8000-000000000001',
       '10000000-0000-4000-8000-000000000001',
       'related_to');
    raise exception 'Self-connection unexpectedly succeeded';
  exception when check_violation then
    null;
  end;
end;
$$;

-- Authenticated clients cannot forge or rewrite history directly.
do $$
begin
  begin
    insert into public.thought_revisions
      (thought_id, user_id, revision_number, title, body)
    values
      ('10000000-0000-4000-8000-000000000001', auth.uid(), 99, 'Forged', '');
    raise exception 'Direct revision insert unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.timeline_events
      (user_id, thought_id, event_type, summary)
    values
      (auth.uid(), '10000000-0000-4000-8000-000000000001', 'revised', 'Forged event');
    raise exception 'Direct timeline insert unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

-- Switch identity and verify isolation plus cross-user association rejection.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);

do $$
declare
  visible_count integer;
  orphan_count integer;
begin
  select count(*) into visible_count
    from public.thoughts
    where id = '10000000-0000-4000-8000-000000000001';
  if visible_count <> 0 then raise exception 'RLS leaked another user thought'; end if;

  -- A cross-owner thought connection must be rejected by the composite FK.
  begin
    insert into public.thought_connections
      (user_id, source_thought_id, target_thought_id, relationship)
    values
      (auth.uid(),
       '10000000-0000-4000-8000-000000000001',
       '10000000-0000-4000-8000-000000000002',
       'related_to');
    raise exception 'Cross-user thought connection unexpectedly succeeded';
  exception when raise_exception then
    if sqlerrm <> 'Both thoughts must belong to the same user' then raise; end if;
  end;

  -- The evidence RPC must roll back its evidence row if the thought belongs
  -- to another user and the association fails.
  begin
    perform public.add_evidence_to_thought(
      '10000000-0000-4000-8000-000000000001',
      'Should not persist',
      'Cross-user source',
      'https://example.com/private',
      'url',
      'context',
      'Must roll back'
    );
    raise exception 'Cross-user evidence association unexpectedly succeeded';
  exception when raise_exception then
    if sqlerrm <> 'Thought and evidence must belong to the same user' then raise; end if;
  end;

  select count(*) into orphan_count
    from public.evidence
    where user_id = auth.uid()
      and description = 'Should not persist';
  if orphan_count <> 0 then raise exception 'Failed evidence RPC left an orphan evidence row'; end if;
end;
$$;

reset role;
rollback;
