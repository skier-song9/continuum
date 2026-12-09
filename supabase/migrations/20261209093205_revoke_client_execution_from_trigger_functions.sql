-- Trigger and event-trigger functions are invoked by PostgreSQL, not by clients.
-- Remove inherited PUBLIC execution so they cannot be called as exposed RPCs.
revoke all on function public.check_thought_evidence_ownership() from public, anon, authenticated;
revoke all on function public.check_thought_connection_ownership() from public, anon, authenticated;
revoke all on function public.initialize_thought_history() from public, anon, authenticated;
revoke all on function public.record_thought_revision() from public, anon, authenticated;
revoke all on function public.record_thought_evidence_event() from public, anon, authenticated;
revoke all on function public.record_thought_connection_events() from public, anon, authenticated;

-- This helper is created by Supabase on hosted projects, not by the app schema.
-- Keep local PostgreSQL migration tests portable when the helper is absent.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke all on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end;
$$;
