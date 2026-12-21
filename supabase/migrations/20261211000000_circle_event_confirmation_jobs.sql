begin;
alter table public.circle_events add column if not exists last_unconfirmed_alert_at timestamptz;
create or replace function public.reset_circle_event_confirmation_marker()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.schedule_revision is distinct from old.schedule_revision then
    new.confirmation_requested_at := null;
    new.last_unconfirmed_alert_at := null;
  end if;
  return new;
end $$;
drop trigger if exists circle_event_confirmation_marker on public.circle_events;
create trigger circle_event_confirmation_marker before update on public.circle_events for each row execute function public.reset_circle_event_confirmation_marker();

create or replace function public.process_circle_event_confirmation_reminders(p_now timestamptz default now())
returns integer language plpgsql security definer set search_path=public as $$
declare e record; changed integer := 0;
begin
  for e in select * from public.circle_events
    where lifecycle='scheduled' and starts_at is not null and starts_at > p_now
      and starts_at <= p_now + interval '24 hours' and confirmed_schedule_revision is distinct from schedule_revision
  loop
    if e.confirmation_requested_at is null or e.confirmation_requested_at < p_now - interval '24 hours' then
      update public.circle_events set confirmation_requested_at=p_now, updated_at=p_now where id=e.id;
      insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
      values(e.organizer_id,e.organizer_id,'EVENT_CONFIRMATION_REQUESTED',e.circle_id,jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,'destination','before'));
      changed := changed + 1;
    elsif e.last_unconfirmed_alert_at is null or e.last_unconfirmed_alert_at < p_now - interval '6 hours' then
      insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
      select m.user_id,e.organizer_id,'EVENT_CONFIRMATION_REQUESTED',e.circle_id,jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,'destination','before','unconfirmed',true)
      from public.circle_members m where m.circle_id=e.circle_id and m.user_id<>e.organizer_id;
      update public.circle_events set last_unconfirmed_alert_at=p_now, updated_at=p_now where id=e.id;
      changed := changed + 1;
    end if;
  end loop;
  return changed;
end $$;
revoke all on function public.process_circle_event_confirmation_reminders(timestamptz) from public,anon,authenticated;
grant execute on function public.process_circle_event_confirmation_reminders(timestamptz) to service_role;

create or replace function public.create_circle_event_activity(p_event uuid, p_activity_kind text, p_source_kind text, p_source_id uuid default null, p_metadata jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare e public.circle_events; a public.circle_event_activities; begin
  select * into e from public.circle_events where id=p_event;
  if not found or not public.is_circle_member(e.circle_id, auth.uid()) then raise exception 'Event unavailable'; end if;
  if p_activity_kind not in ('moment','voice','update','dare','truth','prediction','rumour','deal','promise') then raise exception 'Invalid activity'; end if;
  insert into public.circle_event_activities(event_id,source_kind,source_id,activity_kind,actor_id,chapter,schedule_revision,metadata)
  values(p_event,p_source_kind,p_source_id,p_activity_kind,auth.uid(),public.event_chapter(p_event),e.schedule_revision,coalesce(p_metadata,'{}'::jsonb)) returning * into a;
  return jsonb_build_object('id',a.id,'eventId',a.event_id,'activityKind',a.activity_kind,'chapter',a.chapter,'scheduleRevision',a.schedule_revision,'metadata',a.metadata);
end $$;
revoke all on function public.create_circle_event_activity(uuid,text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.create_circle_event_activity(uuid,text,text,uuid,jsonb) to authenticated;

create or replace function public.update_circle_event_details(p_event uuid, p_name text, p_description text, p_location text, p_cover_asset_id text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare e public.circle_events; old jsonb;
begin
  select * into e from public.circle_events where id=p_event for update;
  if not found or not public.is_circle_member(e.circle_id, auth.uid()) then raise exception 'Event unavailable'; end if;
  if e.organizer_id<>auth.uid() and not exists(select 1 from public.circles c where c.id=e.circle_id and c.owner_id=auth.uid()) then raise exception 'Organizer required'; end if;
  if nullif(btrim(coalesce(p_name,'')),'') is null then raise exception 'Event name required'; end if;
  old:=to_jsonb(e);
  update public.circle_events set name=left(btrim(p_name),160), description=left(coalesce(p_description,''),2000), location_text=left(nullif(btrim(coalesce(p_location,'')),''),240), cover_asset_id=coalesce(nullif(p_cover_asset_id,''),cover_asset_id), version=version+1, updated_at=now() where id=p_event returning * into e;
  insert into public.circle_event_history(event_id,action,actor_id,schedule_revision,previous_value,next_value) values(e.id,'details_updated',auth.uid(),e.schedule_revision,old,to_jsonb(e));
  return jsonb_build_object('id',e.id,'circleId',e.circle_id,'name',e.name,'organizerId',e.organizer_id,'lifecycle',e.lifecycle,'scheduleRevision',e.schedule_revision,'version',e.version,'startsAt',e.starts_at,'endsAt',e.ends_at,'confirmedAt',e.confirmed_at,'completedAt',e.completed_at);
end $$;
revoke all on function public.update_circle_event_details(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.update_circle_event_details(uuid,text,text,text,text) to authenticated;

create or replace function public.project_circle_event_activity()
returns trigger language plpgsql security definer set search_path=public as $$
declare row jsonb := to_jsonb(new); eid uuid; sid uuid; actor uuid; kind text; payload jsonb;
begin
  eid := nullif(row->>'event_id','')::uuid;
  if eid is null then return new; end if;
  sid := nullif(row->>'id','')::uuid;
  actor := coalesce(nullif(row->>'author_id','')::uuid, nullif(row->>'creator_id','')::uuid, nullif(row->>'user_id','')::uuid);
  kind := case TG_TABLE_NAME when 'posts' then 'moment' when 'stories' then 'moment' when 'dares' then 'dare' when 'truths' then 'truth' when 'predictions' then 'prediction' when 'drama_posts' then coalesce(row->>'kind','update') when 'verdicts' then 'update' else 'update' end;
  payload := jsonb_build_object('table',TG_TABLE_NAME,'title',coalesce(row->>'title',row->>'name'), 'body',coalesce(row->>'body',row->>'content'), 'mediaUrl',coalesce(row->>'media_url',(row->'metadata')->>'media_url'), 'mediaType',coalesce(row->>'media_type',(row->'metadata')->>'media_type'));
  insert into public.circle_event_activities(event_id,source_kind,source_id,activity_kind,actor_id,chapter,schedule_revision,metadata)
  select eid,TG_TABLE_NAME,sid,kind,actor,public.event_chapter(eid),e.schedule_revision,payload from public.circle_events e where e.id=eid
  on conflict(event_id,source_kind,source_id,activity_kind) do update set metadata=excluded.metadata;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['posts','stories','dares','truths','predictions','drama_posts','verdicts'] loop
    execute format('drop trigger if exists project_event_activity on public.%I', t);
    execute format('create trigger project_event_activity after insert or update on public.%I for each row when ((to_jsonb(new)->>''event_id'') is not null) execute function public.project_circle_event_activity()', t);
  end loop;
end $$;
commit;
