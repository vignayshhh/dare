begin;

create or replace function public.update_circle_event_readiness(p_event uuid, p_readiness text, p_revision integer, p_asset_id text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare e public.circle_events; begin
  select * into e from public.circle_events where id=p_event;
  if not found or not public.is_circle_member(e.circle_id, auth.uid()) then raise exception 'Event unavailable'; end if;
  if e.schedule_revision <> p_revision then raise exception 'Schedule changed; refresh and retry'; end if;
  if p_readiness not in ('ready','on_my_way') then raise exception 'Invalid readiness'; end if;
  insert into public.circle_event_attendees(event_id,user_id,response,acknowledged_schedule_revision,readiness,readiness_revision,readiness_asset_id,readiness_updated_at)
  values (p_event,auth.uid(),'going',p_revision,p_readiness,p_revision,p_asset_id,now())
  on conflict(event_id,user_id) do update set readiness=excluded.readiness,readiness_revision=excluded.readiness_revision,readiness_asset_id=excluded.readiness_asset_id,readiness_updated_at=excluded.readiness_updated_at;
  insert into public.circle_event_activities(event_id,source_kind,source_id,activity_kind,actor_id,chapter,schedule_revision,metadata)
  values(p_event,'attendee',auth.uid(),'readiness',auth.uid(),public.event_chapter(p_event),p_revision,jsonb_build_object('readiness',p_readiness))
  on conflict do nothing;
  return jsonb_build_object('eventId',p_event,'userId',auth.uid(),'readiness',p_readiness,'scheduleRevision',p_revision);
end $$;

create or replace function public.create_circle_event_request(p_event uuid, p_category text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare e public.circle_events; r public.circle_event_requests; begin
  select * into e from public.circle_events where id=p_event;
  if not found or not public.is_circle_member(e.circle_id, auth.uid()) then raise exception 'Event unavailable'; end if;
  if p_category not in ('organizer_unavailable','schedule_concern','safety_concern','other') then raise exception 'Invalid request'; end if;
  select * into r from public.circle_event_requests where event_id=p_event and member_id=auth.uid() and category=p_category and status='open' order by created_at desc limit 1;
  if not found then
    insert into public.circle_event_requests(event_id,member_id,category,reason) values(p_event,auth.uid(),p_category,left(coalesce(p_reason,''),1000)) returning * into r;
  end if;
  insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
  select e.organizer_id,auth.uid(),'EVENT_CONCERN',e.circle_id,jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'requestId',r.id,'destination','event')
  where e.organizer_id<>auth.uid();
  return jsonb_build_object('id',r.id,'eventId',r.event_id,'category',r.category,'status',r.status);
end $$;

revoke all on function public.update_circle_event_readiness(uuid,text,integer,text) from public,anon,authenticated;
revoke all on function public.create_circle_event_request(uuid,text,text) from public,anon,authenticated;
grant execute on function public.update_circle_event_readiness(uuid,text,integer,text) to authenticated;
grant execute on function public.create_circle_event_request(uuid,text,text) to authenticated;
commit;
