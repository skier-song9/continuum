-- Atomic evidence capture: the evidence record and its thought association
-- are committed together or not at all.
alter table public.evidence
  add constraint evidence_source_url_http_check
  check (source_url is null or source_url ~* '^https?://');

create or replace function public.add_evidence_to_thought(
  p_thought_id uuid,
  p_description text,
  p_source_title text,
  p_source_url text,
  p_source_type text,
  p_relationship text,
  p_interpretation text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_evidence_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.evidence
    (user_id, description, source_title, source_url, source_type)
  values
    (v_user_id, trim(p_description), nullif(trim(p_source_title), ''),
     nullif(trim(p_source_url), ''), p_source_type)
  returning id into v_evidence_id;

  insert into public.thought_evidence
    (thought_id, evidence_id, user_id, relationship, interpretation)
  values
    (p_thought_id, v_evidence_id, v_user_id, p_relationship,
     nullif(trim(p_interpretation), ''));

  return v_evidence_id;
end;
$$;

revoke all on function public.add_evidence_to_thought(uuid, text, text, text, text, text, text) from public;
grant execute on function public.add_evidence_to_thought(uuid, text, text, text, text, text, text) to authenticated;
