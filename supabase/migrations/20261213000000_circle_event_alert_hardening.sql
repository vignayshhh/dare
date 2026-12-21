begin;

-- Confirmation jobs run frequently. Keep the first request, then send a
-- reminder and the member-facing unconfirmed warning after six hours while
-- the Event is still inside its confirmation window. A 24-hour interval made
-- the warning arrive after the scheduled start in practice.
create or replace function public.process_circle_event_confirmation_reminders(p_now timestamptz default now())
returns integer
language plpgsql
security definer
set search_path=public
as $$
declare
  e record;
  changed integer := 0;
begin
  for e in
    select *
    from public.circle_events
    where lifecycle='scheduled'
      and starts_at is not null
      and starts_at > p_now
      and starts_at <= p_now + interval '24 hours'
      and confirmed_schedule_revision is distinct from schedule_revision
  loop
    if e.confirmation_requested_at is null then
      update public.circle_events
      set confirmation_requested_at=p_now, last_unconfirmed_alert_at=null, updated_at=p_now
      where id=e.id;
      insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
      select e.organizer_id,e.organizer_id,'EVENT_CONFIRMATION_REQUESTED',e.circle_id,
        jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,'destination','before');
      changed := changed + 1;
    elsif e.confirmation_requested_at <= p_now - interval '6 hours'
      and (e.last_unconfirmed_alert_at is null or e.last_unconfirmed_alert_at < e.confirmation_requested_at)
    then
      insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
      select e.organizer_id,e.organizer_id,'EVENT_CONFIRMATION_REMINDER',e.circle_id,
        jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,'destination','before');
      insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
      select m.user_id,e.organizer_id,'EVENT_UNCONFIRMED',e.circle_id,
        jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,'destination','before','unconfirmed',true)
      from public.circle_members m
      where m.circle_id=e.circle_id and m.user_id<>e.organizer_id;
      update public.circle_events set last_unconfirmed_alert_at=p_now, updated_at=p_now where id=e.id;
      changed := changed + 1;
    end if;
  end loop;
  return changed;
end $$;

-- Preserve the old and new schedule in actionable status alerts, and make
-- each recipient receive one alert per event/revision/status combination.
create or replace function public.transition_circle_event(
  p_event uuid,
  p_action text,
  p_expected_version integer default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null,
  p_reason text default null,
  p_new_organizer uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  e public.circle_events;
  old public.circle_events;
  old_json jsonb;
  new_revision integer;
  target uuid;
  alert_type text;
  alert_payload jsonb;
begin
  select * into e from public.circle_events where id=p_event for update;
  if not found or not public.is_circle_member(e.circle_id,auth.uid()) then raise exception 'Event unavailable'; end if;
  if e.organizer_id<>auth.uid() and not exists(select 1 from public.circles c where c.id=e.circle_id and c.owner_id=auth.uid()) then raise exception 'Organizer required'; end if;
  if p_expected_version is not null and e.version<>p_expected_version then raise exception 'Event changed; refresh and retry'; end if;
  old := e;
  old_json := to_jsonb(e);
  new_revision := e.schedule_revision;
  if p_action in ('reschedule','postpone') then
    if p_starts_at is not null and (p_starts_at <= now() or (p_ends_at is not null and p_ends_at<=p_starts_at)) then raise exception 'Invalid schedule'; end if;
    new_revision := e.schedule_revision + 1;
    update public.circle_events
    set starts_at=p_starts_at, ends_at=p_ends_at,
        lifecycle=case when p_starts_at is null then 'postponed' else 'scheduled' end,
        schedule_revision=new_revision, version=version+1,
        confirmed_at=null, confirmed_by=null, confirmed_schedule_revision=null,
        updated_at=now()
    where id=e.id returning * into e;
    update public.circle_event_attendees
    set readiness=null, readiness_revision=null, readiness_asset_id=null, readiness_updated_at=null
    where event_id=e.id;
  elsif p_action='confirm' then
    if e.lifecycle not in ('scheduled','live') then raise exception 'Only scheduled or live Events can be confirmed'; end if;
    update public.circle_events
    set confirmed_at=now(),confirmed_by=auth.uid(),confirmed_schedule_revision=schedule_revision,version=version+1,updated_at=now()
    where id=e.id returning * into e;
  elsif p_action='cancel' then
    if e.lifecycle in ('cancelled','completed') then raise exception 'Event cannot be cancelled in its current state'; end if;
    update public.circle_events
    set lifecycle='cancelled',cancelled_at=now(),cancelled_by=auth.uid(),cancellation_reason=p_reason,version=version+1,updated_at=now()
    where id=e.id returning * into e;
  elsif p_action='complete' then
    if e.lifecycle='cancelled' then raise exception 'Cancelled Events cannot be completed'; end if;
    update public.circle_events
    set lifecycle='completed',completed_at=coalesce(completed_at,now()),completed_by=auth.uid(),version=version+1,updated_at=now()
    where id=e.id returning * into e;
  elsif p_action='transfer' then
    target:=p_new_organizer;
    if target is null or not public.is_circle_member(e.circle_id,target) then raise exception 'New organizer must be a Circle member'; end if;
    update public.circle_events set organizer_id=target,version=version+1,updated_at=now() where id=e.id returning * into e;
  else
    raise exception 'Unsupported Event action';
  end if;

  insert into public.circle_event_history(event_id,action,actor_id,schedule_revision,previous_value,next_value,reason)
  values(e.id,p_action,auth.uid(),new_revision,old_json,to_jsonb(e),p_reason);
  insert into public.circle_event_activities(event_id,source_kind,source_id,activity_kind,actor_id,chapter,schedule_revision,metadata)
  values(e.id,'event',e.id,p_action,auth.uid(),public.event_chapter(e.id),e.schedule_revision,jsonb_build_object('reason',p_reason))
  on conflict do nothing;

  alert_type := case p_action
    when 'confirm' then 'EVENT_CONFIRMED'
    when 'reschedule' then 'EVENT_RESCHEDULED'
    when 'postpone' then 'EVENT_POSTPONED'
    when 'cancel' then 'EVENT_CANCELLED'
    when 'complete' then 'EVENT_COMPLETED'
    else 'EVENT_INVITATION'
  end;
  alert_payload := jsonb_build_object(
    'eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,
    'destination',case when p_action='complete' then 'after' else 'event' end,
    'oldStartsAt',old.starts_at,'oldEndsAt',old.ends_at,
    'newStartsAt',e.starts_at,'newEndsAt',e.ends_at,'reason',p_reason
  );
  insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
  select m.user_id,auth.uid(),alert_type,e.circle_id,alert_payload
  from public.circle_members m
  where m.circle_id=e.circle_id and m.user_id<>auth.uid()
    and not exists(
      select 1 from public.alerts a
      where a.recipient_id=m.user_id and a.type=alert_type
        and a.payload->>'eventId'=e.id::text
        and a.payload->>'scheduleRevision'=e.schedule_revision::text
    );
  return jsonb_build_object('id',e.id,'circleId',e.circle_id,'name',e.name,'organizerId',e.organizer_id,'lifecycle',e.lifecycle,'scheduleRevision',e.schedule_revision,'version',e.version,'startsAt',e.starts_at,'endsAt',e.ends_at,'confirmedAt',e.confirmed_at,'completedAt',e.completed_at);
end $$;

revoke all on function public.process_circle_event_confirmation_reminders(timestamptz) from public,anon,authenticated;
grant execute on function public.process_circle_event_confirmation_reminders(timestamptz) to service_role;
revoke all on function public.transition_circle_event(uuid,text,integer,timestamptz,timestamptz,text,uuid) from public,anon,authenticated;
grant execute on function public.transition_circle_event(uuid,text,integer,timestamptz,timestamptz,text,uuid) to authenticated;
commit;
