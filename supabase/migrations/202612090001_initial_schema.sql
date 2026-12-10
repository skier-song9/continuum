-- Continuum initial schema
-- Apply with the Supabase CLI or SQL editor.

create extension if not exists pgcrypto;

create table public.thoughts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  body text not null default '',
  kind text not null default 'idea'
    check (kind in ('idea', 'question', 'hypothesis', 'observation', 'interpretation', 'decision')),
  status text not null default 'active'
    check (status in ('active', 'on_hold', 'resolved', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create index thoughts_user_updated_idx on public.thoughts (user_id, updated_at desc);
create index thoughts_user_status_idx on public.thoughts (user_id, status);

create table public.thought_revisions (
  id uuid primary key default gen_random_uuid(),
  thought_id uuid not null references public.thoughts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  revision_number integer not null check (revision_number > 0),
  title text not null,
  body text not null default '',
  change_note text,
  created_at timestamptz not null default now(),
  unique (thought_id, revision_number),
  unique (thought_id, id)
);

create index thought_revisions_history_idx
  on public.thought_revisions (thought_id, revision_number desc);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null check (char_length(trim(description)) > 0),
  source_title text,
  source_url text,
  source_type text not null default 'other'
    check (source_type in ('url', 'document', 'conversation', 'observation', 'other')),
  captured_at timestamptz,
  created_at timestamptz not null default now()
);

create index evidence_user_created_idx on public.evidence (user_id, created_at desc);

create table public.thought_evidence (
  thought_id uuid not null references public.thoughts(id) on delete cascade,
  evidence_id uuid not null references public.evidence(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  relationship text not null
    check (relationship in ('supports', 'challenges', 'context')),
  interpretation text,
  created_at timestamptz not null default now(),
  primary key (thought_id, evidence_id)
);

create table public.thought_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_thought_id uuid not null references public.thoughts(id) on delete cascade,
  target_thought_id uuid not null references public.thoughts(id) on delete cascade,
  relationship text not null
    check (relationship in ('supports', 'challenges', 'refines', 'derives_from', 'related_to', 'duplicates')),
  note text,
  created_at timestamptz not null default now(),
  check (source_thought_id <> target_thought_id),
  unique (source_thought_id, target_thought_id, relationship)
);

create index thought_connections_source_idx
  on public.thought_connections (source_thought_id, created_at desc);
create index thought_connections_target_idx
  on public.thought_connections (target_thought_id, created_at desc);

create table public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  thought_id uuid not null references public.thoughts(id) on delete cascade,
  event_type text not null
    check (event_type in ('created', 'revised', 'evidence_attached', 'connection_created', 'status_changed')),
  reference_id uuid,
  summary text,
  created_at timestamptz not null default now()
);

create index timeline_events_thought_history_idx
  on public.timeline_events (thought_id, created_at desc);

-- Enforce consistent ownership for related records. These triggers prevent
-- clients from linking records belonging to different users.
create or replace function public.check_thought_evidence_ownership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.thoughts t
    join public.evidence e on e.id = new.evidence_id
    where t.id = new.thought_id
      and t.user_id = new.user_id
      and e.user_id = new.user_id
  ) then
    raise exception 'Thought and evidence must belong to the same user';
  end if;
  return new;
end;
$$;

create trigger thought_evidence_ownership_check
before insert or update on public.thought_evidence
for each row execute function public.check_thought_evidence_ownership();

create or replace function public.check_thought_connection_ownership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.thoughts s
    join public.thoughts t on t.id = new.target_thought_id
    where s.id = new.source_thought_id
      and s.user_id = new.user_id
      and t.user_id = new.user_id
  ) then
    raise exception 'Both thoughts must belong to the same user';
  end if;
  return new;
end;
$$;

create trigger thought_connection_ownership_check
before insert or update on public.thought_connections
for each row execute function public.check_thought_connection_ownership();

-- All user data is private by default. The authenticated user's UID is the
-- only permitted owner identity; clients cannot choose another user_id.
alter table public.thoughts enable row level security;
alter table public.thought_revisions enable row level security;
alter table public.evidence enable row level security;
alter table public.thought_evidence enable row level security;
alter table public.thought_connections enable row level security;
alter table public.timeline_events enable row level security;

create policy "Users manage their own thoughts"
on public.thoughts for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users read their own revisions"
on public.thought_revisions for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users create their own revisions"
on public.thought_revisions for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users manage their own evidence"
on public.evidence for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own thought evidence"
on public.thought_evidence for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own connections"
on public.thought_connections for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users read their own timeline"
on public.timeline_events for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users create their own timeline events"
on public.timeline_events for insert to authenticated
with check ((select auth.uid()) = user_id);

-- Initial thought state is revision 1 plus a creation event.
create or replace function public.initialize_thought_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.thought_revisions
    (thought_id, user_id, revision_number, title, body, change_note)
  values
    (new.id, new.user_id, 1, new.title, new.body, 'Initial version');

  insert into public.timeline_events
    (user_id, thought_id, event_type, summary)
  values
    (new.user_id, new.id, 'created', 'Thought created');

  return new;
end;
$$;

create trigger thought_created_history
after insert on public.thoughts
for each row execute function public.initialize_thought_history();

-- Meaningful content edits create immutable snapshots and timeline events.
create or replace function public.record_thought_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_revision integer;
begin
  if new.title is distinct from old.title or new.body is distinct from old.body then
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

    new.updated_at := now();
  elsif new.status is distinct from old.status then
    insert into public.timeline_events
      (user_id, thought_id, event_type, summary)
    values
      (new.user_id, new.id, 'status_changed', 'Thought status changed');

    new.updated_at := now();
  end if;

  return new;
end;
$$;

create trigger thought_revision_history
before update on public.thoughts
for each row execute function public.record_thought_revision();

-- Revision rows are append-only for authenticated clients. No UPDATE or
-- DELETE policies are granted.
