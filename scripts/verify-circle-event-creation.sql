-- Run inside a transaction and roll back: no test Event or invitations persist.
begin;
do $$
declare
  v_circle uuid;
  v_actor uuid;
  v_event uuid;
  v_result jsonb;
  v_members integer;
begin
  select cm.circle_id,cm.user_id into v_circle,v_actor
  from public.circle_members cm
  where (select count(*) from public.circle_members others where others.circle_id=cm.circle_id)>1
  limit 1;
  if v_circle is null then raise exception 'Verification requires a Circle with at least two members'; end if;
  perform set_config('request.jwt.claim.sub',v_actor::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_actor,'role','authenticated')::text,true);
  perform set_config('request.headers',jsonb_build_object('x-circle-id',v_circle)::text,true);

  v_result := public.create_circle_event(v_circle,'Event creation regression test','Rolled back',now()+interval '2 days',now()+interval '2 days 2 hours','UTC');
  v_event := (v_result->>'id')::uuid;
  if not exists(select 1 from public.circle_events where id=v_event and organizer_id=v_actor and creator_id=v_actor) then
    raise exception 'Event was not created with the authenticated organizer';
  end if;
  select count(*) into v_members from public.circle_members where circle_id=v_circle;
  if (select count(*) from public.circle_event_attendees where event_id=v_event)<>v_members then
    raise exception 'Missing Event attendees';
  end if;
  if not exists(select 1 from public.circle_event_attendees where event_id=v_event and user_id=v_actor and response='going') then
    raise exception 'Organizer RSVP missing';
  end if;
  if (select count(*) from public.alerts where payload->>'eventId'=v_event::text and type='EVENT_INVITATION')<>v_members-1 then
    raise exception 'Invitation fan-out incorrect';
  end if;
  if not exists(select 1 from public.circle_event_history where event_id=v_event and action='created') then
    raise exception 'Creation history missing';
  end if;

  begin
    perform public.create_circle_event(v_circle,'Invalid end','',now()+interval '2 days',now()+interval '1 day','UTC');
    raise exception 'Invalid end was accepted';
  exception when raise_exception then
    if sqlerrm <> 'Event end must be after start' then raise; end if;
  end;
  begin
    perform public.create_circle_event(v_circle,'Past start','',now()-interval '1 day',null,'UTC');
    raise exception 'Past start was accepted';
  exception when raise_exception then
    if sqlerrm <> 'Event must start in the future' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','{}',true);
  begin
    perform public.create_circle_event(v_circle,'Unauthorized','',now()+interval '2 days',null,'UTC');
    raise exception 'Unauthenticated creation was accepted';
  exception when raise_exception then
    if sqlerrm <> 'Circle membership required' then raise; end if;
  end;
end $$;
select 'PASS: creation, attendees, organizer RSVP, invitations, history, schedule validation, authentication' as result;
rollback;
