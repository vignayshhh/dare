begin;

-- Additive Event lifecycle foundation. Existing circle_events IDs remain stable.
alter table public.circle_events
  add column if not exists organizer_id uuid references public.profiles(id),
  add column if not exists event_type text not null default 'other',
  add column if not exists cover_asset_id text,
  add column if not exists cover_focal_x numeric,
  add column if not exists cover_focal_y numeric,
  add column if not exists location_text text,
  add column if not exists timezone text,
  add column if not exists lifecycle text not null default 'scheduled',
  add column if not exists schedule_revision integer not null default 1,
  add column if not exists version integer not null default 1,
  add column if not exists confirmed_at timestamptz,
  add column if not exists confirmed_by uuid references public.profiles(id),
  add column if not exists confirmed_schedule_revision integer,
  add column if not exists confirmation_requested_at timestamptz,
  add column if not exists live_started_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancelled_by uuid references public.profiles(id),
  add column if not exists cancellation_reason text,
  add column if not exists completed_by uuid references public.profiles(id),
  add column if not exists updated_at timestamptz not null default now();

update public.circle_events set organizer_id=creator_id where organizer_id is null;
update public.circle_events set timezone='UTC' where timezone is null;
alter table public.circle_events alter column organizer_id set not null;
alter table public.circle_events add constraint circle_events_type_check check(event_type in ('birthday','hangout','trip','party','other'));
alter table public.circle_events add constraint circle_events_lifecycle_check check(lifecycle in ('scheduled','live','postponed','completed','cancelled'));
create index if not exists circle_events_circle_lifecycle_start_idx on public.circle_events(circle_id,lifecycle,starts_at,id);

create table if not exists public.circle_event_attendees (
  event_id uuid not null references public.circle_events(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  invited_at timestamptz not null default now(),
  response text not null default 'no_response' check(response in ('going','maybe','not_going','no_response')),
  responded_at timestamptz,
  acknowledged_schedule_revision integer not null default 1,
  readiness text check(readiness in ('ready','on_my_way')),
  readiness_revision integer,
  readiness_asset_id text,
  readiness_updated_at timestamptz,
  left_at timestamptz,
  primary key(event_id,user_id)
);
alter table public.circle_event_attendees enable row level security;
create policy circle_event_attendees_read on public.circle_event_attendees for select to authenticated using(exists(select 1 from public.circle_events e where e.id=event_id and public.has_circle_access(e.circle_id)));
create policy circle_event_attendees_self_write on public.circle_event_attendees for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.circle_events e where e.id=event_id and public.has_circle_access(e.circle_id)));
create policy circle_event_attendees_self_update on public.circle_event_attendees for update to authenticated using(user_id=auth.uid() and exists(select 1 from public.circle_events e where e.id=event_id and public.has_circle_access(e.circle_id))) with check(user_id=auth.uid());
grant select,insert,update on public.circle_event_attendees to authenticated;
grant all on public.circle_event_attendees to service_role;

create table if not exists public.circle_event_history (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.circle_events(id) on delete cascade,
  action text not null, actor_id uuid references public.profiles(id), schedule_revision integer not null,
  previous_value jsonb, next_value jsonb, reason text, created_at timestamptz not null default now()
);
alter table public.circle_event_history enable row level security;
create policy circle_event_history_read on public.circle_event_history for select to authenticated using(exists(select 1 from public.circle_events e where e.id=event_id and public.has_circle_access(e.circle_id)));
grant select on public.circle_event_history to authenticated;
grant all on public.circle_event_history to service_role;
create index if not exists circle_event_history_cursor_idx on public.circle_event_history(event_id,created_at desc,id desc);

create table if not exists public.circle_event_activities (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.circle_events(id) on delete cascade,
  source_kind text not null, source_id uuid, activity_kind text not null, actor_id uuid references public.profiles(id),
  chapter text not null check(chapter in ('before','during','after')), schedule_revision integer not null,
  occurred_at timestamptz not null default now(), metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), unique(event_id,source_kind,source_id,activity_kind)
);
alter table public.circle_event_activities enable row level security;
create policy circle_event_activities_read on public.circle_event_activities for select to authenticated using(exists(select 1 from public.circle_events e where e.id=event_id and public.has_circle_access(e.circle_id)));
grant select on public.circle_event_activities to authenticated;
grant all on public.circle_event_activities to service_role;
create index if not exists circle_event_activities_feed_idx on public.circle_event_activities(event_id,chapter,occurred_at desc,id desc);

create table if not exists public.circle_event_highlights (
  event_id uuid not null references public.circle_events(id) on delete cascade,
  activity_id uuid not null references public.circle_event_activities(id) on delete cascade,
  chapter text not null check(chapter in ('before','during','after')), position integer not null,
  selected_by uuid references public.profiles(id), selected_at timestamptz not null default now(),
  primary key(event_id,activity_id)
);
alter table public.circle_event_highlights enable row level security;
create policy circle_event_highlights_read on public.circle_event_highlights for select to authenticated using(exists(select 1 from public.circle_events e where e.id=event_id and public.has_circle_access(e.circle_id)));
grant select on public.circle_event_highlights to authenticated;
grant all on public.circle_event_highlights to service_role;

create table if not exists public.circle_event_requests (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.circle_events(id) on delete cascade,
  member_id uuid not null references public.profiles(id), category text not null, reason text, status text not null default 'open',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.circle_event_requests enable row level security;
create policy circle_event_requests_read on public.circle_event_requests for select to authenticated using(member_id=auth.uid() or exists(select 1 from public.circle_events e where e.id=event_id and e.organizer_id=auth.uid()));
grant select on public.circle_event_requests to authenticated;
grant all on public.circle_event_requests to service_role;

create or replace function public.event_chapter(p_event_id uuid, p_at timestamptz default now()) returns text
language sql stable security definer set search_path=public as $$
 select case when e.completed_at is not null then 'after' when e.starts_at is null or p_at < e.starts_at then 'before' else 'during' end
 from public.circle_events e where e.id=p_event_id
$$;

create or replace function public.ensure_circle_event(p_event uuid, p_user uuid) returns public.circle_events
language plpgsql security definer set search_path=public as $$
declare e public.circle_events; begin
 select * into e from public.circle_events where id=p_event for update;
 if not found or not public.is_circle_member(e.circle_id,p_user) then raise exception 'Event unavailable'; end if;
 return e;
end $$;

create or replace function public.create_circle_event(p_circle uuid,p_name text,p_description text,p_starts_at timestamptz,p_ends_at timestamptz,p_timezone text,p_event_type text default 'other',p_cover_asset_id text default null,p_location text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare e public.circle_events; m uuid; begin
 if auth.uid() is null or not public.is_circle_member(p_circle,auth.uid()) then raise exception 'Circle membership required'; end if;
 if p_starts_at is null or p_starts_at <= now() then raise exception 'Event must start in the future'; end if;
 if p_ends_at is not null and p_ends_at <= p_starts_at then raise exception 'Event end must be after start'; end if;
 insert into public.circle_events(circle_id,creator_id,organizer_id,name,description,starts_at,ends_at,timezone,event_type,cover_asset_id,location_text)
 values(p_circle,auth.uid(),auth.uid(),btrim(p_name),coalesce(p_description,''),p_starts_at,p_ends_at,coalesce(nullif(p_timezone,''),'UTC'),coalesce(p_event_type,'other'),p_cover_asset_id,p_location) returning * into e;
 insert into public.circle_event_attendees(event_id,user_id,response) select e.id,user_id,case when user_id=auth.uid() then 'going' else 'no_response' end from public.circle_members where circle_id=p_circle on conflict do nothing;
 insert into public.circle_event_history(event_id,action,actor_id,schedule_revision,next_value) values(e.id,'created',auth.uid(),e.schedule_revision,to_jsonb(e));
 insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
 select m.user_id,auth.uid(),'EVENT_INVITATION',e.circle_id,jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,'destination','rsvp')
 from public.circle_members m where m.circle_id=e.circle_id and m.user_id<>auth.uid();
 return jsonb_build_object('id',e.id,'circleId',e.circle_id,'name',e.name,'organizerId',e.organizer_id,'lifecycle',e.lifecycle,'scheduleRevision',e.schedule_revision);
end $$;

create or replace function public.transition_circle_event(p_event uuid,p_action text,p_expected_version integer default null,p_starts_at timestamptz default null,p_ends_at timestamptz default null,p_reason text default null,p_new_organizer uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare e public.circle_events; old jsonb; new_revision integer; target uuid; begin
 select * into e from public.circle_events where id=p_event for update;
 if not found or not public.is_circle_member(e.circle_id,auth.uid()) then raise exception 'Event unavailable'; end if;
 if e.organizer_id<>auth.uid() and not exists(select 1 from public.circles c where c.id=e.circle_id and c.owner_id=auth.uid()) then raise exception 'Organizer required'; end if;
 if p_expected_version is not null and e.version<>p_expected_version then raise exception 'Event changed; refresh and retry'; end if;
 old:=to_jsonb(e); new_revision:=e.schedule_revision;
 if p_action in ('reschedule','postpone') then
   if p_starts_at is not null and (p_starts_at <= now() or (p_ends_at is not null and p_ends_at<=p_starts_at)) then raise exception 'Invalid schedule'; end if;
   new_revision:=e.schedule_revision+1;
   update public.circle_events set starts_at=p_starts_at,ends_at=p_ends_at,lifecycle=case when p_starts_at is null then 'postponed' else 'scheduled' end, schedule_revision=new_revision,version=version+1,confirmed_at=null,confirmed_by=null,confirmed_schedule_revision=null,updated_at=now() where id=e.id returning * into e;
   update public.circle_event_attendees set readiness=null,readiness_revision=null,readiness_asset_id=null,readiness_updated_at=null where event_id=e.id;
 elsif p_action='confirm' then
   update public.circle_events set confirmed_at=now(),confirmed_by=auth.uid(),confirmed_schedule_revision=schedule_revision,version=version+1,updated_at=now() where id=e.id returning * into e;
 elsif p_action='cancel' then
   update public.circle_events set lifecycle='cancelled',cancelled_at=now(),cancelled_by=auth.uid(),cancellation_reason=p_reason,version=version+1,updated_at=now() where id=e.id returning * into e;
 elsif p_action='complete' then
   update public.circle_events set lifecycle='completed',completed_at=coalesce(completed_at,now()),completed_by=auth.uid(),version=version+1,updated_at=now() where id=e.id and lifecycle<>'cancelled' returning * into e;
 elsif p_action='transfer' then
   target:=p_new_organizer; if target is null or not public.is_circle_member(e.circle_id,target) then raise exception 'New organizer must be a Circle member'; end if;
   update public.circle_events set organizer_id=target,version=version+1,updated_at=now() where id=e.id returning * into e;
 else raise exception 'Unsupported Event action'; end if;
 insert into public.circle_event_history(event_id,action,actor_id,schedule_revision,previous_value,next_value,reason) values(e.id,p_action,auth.uid(),new_revision,old,to_jsonb(e),p_reason);
 insert into public.circle_event_activities(event_id,source_kind,source_id,activity_kind,actor_id,chapter,schedule_revision,metadata) values(e.id,'event',e.id,p_action,auth.uid(),public.event_chapter(e.id),e.schedule_revision,jsonb_build_object('reason',p_reason)) on conflict do nothing;
 insert into public.alerts(recipient_id,actor_id,type,circle_id,payload)
   select m.user_id,auth.uid(),case p_action when 'confirm' then 'EVENT_CONFIRMED' when 'reschedule' then 'EVENT_RESCHEDULED' when 'postpone' then 'EVENT_POSTPONED' when 'cancel' then 'EVENT_CANCELLED' when 'complete' then 'EVENT_COMPLETED' else 'EVENT_INVITATION' end,e.circle_id,
   jsonb_build_object('eventId',e.id,'circleId',e.circle_id,'scheduleRevision',e.schedule_revision,'destination',case when p_action='complete' then 'after' else 'event' end)
 from public.circle_members m where m.circle_id=e.circle_id and m.user_id<>auth.uid();
 return jsonb_build_object('id',e.id,'circleId',e.circle_id,'name',e.name,'organizerId',e.organizer_id,'lifecycle',e.lifecycle,'scheduleRevision',e.schedule_revision,'version',e.version,'startsAt',e.starts_at,'endsAt',e.ends_at,'confirmedAt',e.confirmed_at,'completedAt',e.completed_at);
end $$;

create or replace function public.update_circle_event_rsvp(p_event uuid,p_response text,p_revision integer) returns jsonb
language plpgsql security definer set search_path=public as $$
declare e public.circle_events; begin
 select * into e from public.circle_events where id=p_event;
 if not found or not public.is_circle_member(e.circle_id,auth.uid()) then raise exception 'Event unavailable'; end if;
 if e.schedule_revision<>p_revision then raise exception 'Schedule changed; refresh and retry'; end if;
 if p_response not in ('going','maybe','not_going','no_response') then raise exception 'Invalid RSVP'; end if;
 insert into public.circle_event_attendees(event_id,user_id,response,responded_at,acknowledged_schedule_revision) values(p_event,auth.uid(),p_response,now(),p_revision)
 on conflict(event_id,user_id) do update set response=excluded.response,responded_at=excluded.responded_at,acknowledged_schedule_revision=excluded.acknowledged_schedule_revision,left_at=null;
 return jsonb_build_object('eventId',p_event,'userId',auth.uid(),'response',p_response,'scheduleRevision',p_revision);
end $$;

revoke all on function public.create_circle_event(uuid,text,text,timestamptz,timestamptz,text,text,text,text) from public,anon,authenticated;
revoke all on function public.transition_circle_event(uuid,text,integer,timestamptz,timestamptz,text,uuid) from public,anon,authenticated;
revoke all on function public.update_circle_event_rsvp(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.create_circle_event(uuid,text,text,timestamptz,timestamptz,text,text,text,text) to authenticated;
grant execute on function public.transition_circle_event(uuid,text,integer,timestamptz,timestamptz,text,uuid) to authenticated;
grant execute on function public.update_circle_event_rsvp(uuid,text,integer) to authenticated;
alter table public.circle_events enable row level security;
drop policy if exists circle_events_update on public.circle_events;
create policy circle_events_update on public.circle_events for update to authenticated using((organizer_id=auth.uid() or exists(select 1 from public.circles c where c.id=circle_events.circle_id and c.owner_id=auth.uid())) and public.has_circle_access(circle_id));
alter publication supabase_realtime add table public.circle_event_activities;
commit;
