begin;

-- The deployed invitation deduplication referenced transition_circle_event's
-- p_action parameter. Creation has no such parameter, so every valid insert
-- rolled back with undefined_column. Creation always sends EVENT_INVITATION.
create or replace function public.create_circle_event(
  p_circle uuid, p_name text, p_description text,
  p_starts_at timestamptz, p_ends_at timestamptz, p_timezone text,
  p_event_type text default 'other', p_cover_asset_id text default null,
  p_location text default null
)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  e public.circle_events;
begin
  if auth.uid() is null or not public.is_circle_member(p_circle,auth.uid()) then
    raise exception 'Circle membership required';
  end if;
  if p_starts_at is null or p_starts_at <= now() then
    raise exception 'Event must start in the future';
  end if;
  if p_ends_at is not null and p_ends_at <= p_starts_at then
    raise exception 'Event end must be after start';
  end if;
  insert into public.circle_events(circle_id,creator_id,organizer_id,name,description,starts_at,ends_at,timezone,event_type,cover_asset_id,location_text)
  values(p_circle,auth.uid(),auth.uid(),btrim(p_name),coalesce(p_description,''),p_starts_at,p_ends_at,coalesce(nullif(p_timezone,''),'UTC'),coalesce(p_event_type,'other'),p_cover_asset_id,p_location)
  returning * into e;

  insert into public.circle_event_attendees(event_id,user_id,response)
  select e.id,cm.user_id,case when cm.user_id=auth.uid() then 'going' else 'no_response' end
  from public.circle_members cm where cm.circle_id=p_circle
  on conflict do nothing;

  insert into public.circle_event_history(event_id,action,actor_id,schedule_revision,next_value)
  values(e.id,'created',auth.uid(),e.schedule_revision,to_jsonb(e));

  insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
  select cm.user_id,auth.uid(),'EVENT_INVITATION',e.circle_id,
    jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,'destination','rsvp')
  from public.circle_members cm
  where cm.circle_id=e.circle_id and cm.user_id<>auth.uid()
    and not exists (
      select 1 from public.alerts a
      where a.recipient_id=cm.user_id and a.type='EVENT_INVITATION'
        and a.payload->>'eventId'=e.id::text
        and a.payload->>'scheduleRevision'=e.schedule_revision::text
    );
  return jsonb_build_object('id',e.id,'circleId',e.circle_id,'name',e.name,'organizerId',e.organizer_id,'lifecycle',e.lifecycle,'scheduleRevision',e.schedule_revision);
end $$;

revoke all on function public.create_circle_event(uuid,text,text,timestamptz,timestamptz,text,text,text,text) from public,anon,authenticated;
grant execute on function public.create_circle_event(uuid,text,text,timestamptz,timestamptz,text,text,text,text) to authenticated;

commit;
