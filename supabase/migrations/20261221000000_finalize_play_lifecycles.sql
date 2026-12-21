begin;

-- Bounded, idempotent lifecycle closer.  Time itself is never stored as a
-- client-side label: the close timestamps remain the source of truth and this
-- job only records a durable boundary once the deadline has passed.
create or replace function public.finalize_play_lifecycles(p_limit integer default 500)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 500), 1000));
  v_truths integer := 0;
  v_customs integer := 0;
begin
  with due as (
    select id
      from public.truths
     where voting_closes_at is not null
       and voting_closes_at <= timezone('utc', now())
       and voting_closed_at is null
     order by voting_closes_at asc, id asc
     limit v_limit
     for update skip locked
  ), changed as (
    update public.truths t
       set voting_closed_at = timezone('utc', now()),
           lifecycle_revision = coalesce(t.lifecycle_revision, 0) + 1,
           updated_at = timezone('utc', now())
      from due
     where t.id = due.id
    returning t.id
  ) select count(*) into v_truths from changed;

  with due as (
    select id
      from public.drama_posts
     where kind = 'custom'
       and closes_at is not null
       and closes_at <= timezone('utc', now())
       and closed_at is null
     order by closes_at asc, id asc
     limit v_limit
     for update skip locked
  ), changed as (
    update public.drama_posts d
       set closed_at = timezone('utc', now()),
           lifecycle_revision = coalesce(d.lifecycle_revision, 0) + 1,
           updated_at = timezone('utc', now())
      from due
     where d.id = due.id
    returning d.id
  ) select count(*) into v_customs from changed;

  return jsonb_build_object(
    'truthsClosed', v_truths,
    'customsClosed', v_customs,
    'bounded', v_truths = v_limit or v_customs = v_limit
  );
end;
$$;

revoke all on function public.finalize_play_lifecycles(integer) from public;
grant execute on function public.finalize_play_lifecycles(integer) to service_role;

-- A Truth answer starts its audience window. The duration is deliberately
-- server-owned (seven days for now) so a client cannot manufacture a close.
create or replace function public.answer_truth_native(
  p_truth_id uuid,
  p_answer text,
  p_actor_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := coalesce(auth.uid(), p_actor_id);
  result public.truths;
  now_at timestamptz := timezone('utc', now());
begin
  if actor is null
     or (auth.uid() is not null and p_actor_id is not null and auth.uid() <> p_actor_id)
     or nullif(btrim(coalesce(p_answer, '')), '') is null
     or char_length(p_answer) > 5000 then
    raise exception 'truth_forbidden_or_invalid_answer';
  end if;

  update public.truths
     set answer = btrim(p_answer),
         status = 'ANSWERED',
         workflow_state = 'APPROVED',
         answered_at = now_at,
         voting_duration_seconds = coalesce(voting_duration_seconds, 604800),
         voting_closes_at = now_at + make_interval(secs => coalesce(voting_duration_seconds, 604800)),
         updated_at = now_at,
         lifecycle_revision = coalesce(lifecycle_revision, 0) + 1
   where id = p_truth_id
     and receiver_id = actor
     and workflow_state = 'SENT'
  returning * into result;

  if result.id is null then
    if not exists(select 1 from public.truths where id = p_truth_id) then
      raise exception using errcode = 'P0002', message = 'truth_not_found';
    end if;
    raise exception using errcode = '42501', message = 'truth_not_answerable';
  end if;
  return to_jsonb(result) || jsonb_build_object(
    'challenger_id', result.creator_id,
    'state', result.workflow_state,
    'answered_at', result.answered_at,
    'voting_closes_at', result.voting_closes_at,
    'reviewed_at', result.updated_at
  );
end;
$$;

revoke all on function public.answer_truth_native(uuid, text, uuid) from public, anon;
grant execute on function public.answer_truth_native(uuid, text, uuid) to authenticated, service_role;

-- Keep the old symbol from becoming a backdoor for the retired challenger
-- review workflow.  The HTTP endpoint already returns 410; this closes the
-- direct-RPC path as well.
revoke all on function public.review_dare_native(uuid, text, uuid) from public, anon, authenticated;

commit;
