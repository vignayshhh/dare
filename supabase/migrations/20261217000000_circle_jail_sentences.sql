begin;

-- Cases are the sole sentence ledger. Clients may read, but only the RPCs mutate it.
revoke insert, update, delete, truncate, references, trigger on public.circle_jail_cases from authenticated, anon;
create index circle_jail_active_sentence on public.circle_jail_cases(circle_id, sentenced_until)
 where status = 'jailed';

create or replace function public.broadcast_circle_jail_case() returns trigger language plpgsql security definer set search_path=public as $$
declare v_epoch uuid;
begin
 select chat_epoch into v_epoch from circles where id=new.circle_id;
 perform realtime.send(jsonb_build_object('case',new),'jail','circle-chat:'||new.circle_id::text||':'||v_epoch::text,true);
 perform realtime.send(jsonb_build_object('case',new),'jail','circle-jail:'||new.circle_id::text||':'||v_epoch::text,true);
 return null;
end $$;
create or replace function public.rotate_circle_chat_topic() returns trigger language plpgsql security definer set search_path=public as $$
declare v_circle uuid; v_epoch uuid;
begin
 v_circle:=case when TG_OP='DELETE' then old.circle_id else new.circle_id end;
 select chat_epoch into v_epoch from circles where id=v_circle for update;
 update circles set chat_epoch=gen_random_uuid() where id=v_circle;
 perform realtime.send('{}'::jsonb,'rotate','circle-chat:'||v_circle::text||':'||v_epoch::text,true);
 perform realtime.send('{}'::jsonb,'rotate','circle-jail:'||v_circle::text||':'||v_epoch::text,true);
 return null;
end $$;
create policy circle_jail_broadcast_read on realtime.messages for select to authenticated
 using(extension='broadcast' and realtime.topic() like 'circle-jail:%'
 and exists(select 1 from public.circles c where c.deleted_at is null
 and 'circle-jail:'||c.id::text||':'||c.chat_epoch::text=realtime.topic() and public.is_circle_member(c.id)));
create policy circle_jail_broadcast_boundary on realtime.messages as restrictive for select to authenticated
 using(realtime.topic() not like 'circle-jail:%' or exists(select 1 from public.circles c
 where 'circle-jail:'||c.id::text||':'||c.chat_epoch::text=realtime.topic() and public.is_circle_member(c.id)));
create policy circle_jail_no_client_broadcast on realtime.messages as restrictive for insert to authenticated
 with check(realtime.topic() not like 'circle-jail:%');

-- Retire the old six-hour duration, including any sentence already running.
update public.circle_jail_cases set sentenced_until=resolved_at+interval '1 hour'
 where status='jailed' and resolved_at is not null and sentenced_until>resolved_at+interval '1 hour';
update public.circle_chat_messages m set status_until=c.sentenced_until
 from public.circle_jail_cases c where m.interaction_kind='jail' and m.interaction_id=c.id and c.status='jailed';

create or replace function public.guard_circle_chat_jail()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_until timestamptz;
begin
 -- Serialize sending with sentencing so an in-flight send cannot bypass a verdict.
 perform pg_advisory_xact_lock(hashtextextended(new.circle_id::text, 827));
 select sentenced_until into v_until from circle_jail_cases
 where circle_id=new.circle_id and target_id=new.author_id and status='jailed'
 and sentenced_until>clock_timestamp() order by sentenced_until desc limit 1;
 if found then raise exception 'You are in jail until %. You can still read incoming messages.', v_until; end if;
 return new;
end $$;
create trigger circle_chat_jail_guard before insert on public.circle_chat_messages
 for each row execute function public.guard_circle_chat_jail();

create or replace function public.create_circle_jail_case(p_id uuid,p_circle uuid,p_target uuid,p_reason text,p_source uuid default null)
returns public.circle_jail_cases language plpgsql security definer set search_path=public as $$
declare v_case circle_jail_cases; v_eligible uuid[]; v_name text; v_message uuid; v_inmate text;
begin
 if not public.has_circle_access(p_circle) or not public.is_circle_member(p_circle,p_target) or p_target=auth.uid() then raise exception 'Choose another Circle member'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_circle::text,827));
 select * into v_case from circle_jail_cases where id=p_id;
 if found then
  if v_case.creator_id<>auth.uid() or v_case.circle_id<>p_circle or v_case.target_id<>p_target
   or v_case.reason is distinct from btrim(p_reason) or v_case.source_message_id is distinct from p_source
  then raise exception 'Case unavailable'; end if;
  return v_case;
 end if;
 select coalesce(nullif(p.username,''),nullif(p.display_name,''),'This member') into v_inmate
 from circle_jail_cases c join profiles p on p.id=c.target_id
 where c.circle_id=p_circle and c.status='jailed' and c.sentenced_until>clock_timestamp() limit 1;
 if found then raise exception '% is already in jail. Wait till they come out.',v_inmate; end if;
 if exists(select 1 from circle_jail_cases where circle_id=p_circle and target_id=p_target
  and status='jailed' and resolved_at>clock_timestamp()-interval '24 hours')
 then raise exception 'This member has already been sent to jail in the last 24 hours. Try after their cooldown ends.'; end if;
 if exists(select 1 from circle_jail_cases where circle_id=p_circle and target_id=p_target and status='open' and closes_at>clock_timestamp())
 then raise exception 'This member already has an open jail vote'; end if;
 if p_source is not null and not exists(select 1 from circle_chat_messages where id=p_source and circle_id=p_circle and author_id=p_target)
 then raise exception 'Choose a message from this Circle member'; end if;
 select array_agg(user_id order by user_id) into v_eligible from circle_members where circle_id=p_circle;
 insert into circle_jail_cases(id,circle_id,creator_id,target_id,reason,source_message_id,eligible_ids)
 values(p_id,p_circle,auth.uid(),p_target,btrim(p_reason),p_source,v_eligible) returning * into v_case;
 select coalesce(nullif(display_name,''),username,'Circle member') into v_name from profiles where id=auth.uid();
 -- Both the room and a long-pressed message create the same visible chat ballot.
 insert into circle_chat_messages(circle_id,author_id,author_name,body,source_message_id,interaction_kind,interaction_id,status,status_until)
 values(p_circle,auth.uid(),left(v_name,80),left(btrim(p_reason),240),p_source,'jail',p_id,'open',v_case.closes_at) returning id into v_message;
 insert into alerts(recipient_id,actor_id,type,circle_id,payload)
 select member,auth.uid(),'SYSTEM_NOTIFICATION',p_circle,jsonb_build_object('entityId',p_id,'message',v_name||' opened a Jail vote',
 'metadata',jsonb_build_object('interactionKind','jail','interactionId',p_id,'chatMessageId',v_message,'actorName',v_name))
 from unnest(v_eligible) member where member<>auth.uid();
 return v_case;
end $$;

create or replace function public.vote_circle_jail_case(p_case uuid,p_guilty boolean default null)
returns public.circle_jail_cases language plpgsql security definer set search_path=public as $$
declare v_case circle_jail_cases; v_circle uuid; v_yes integer; v_no integer; v_total integer; v_now timestamptz;
begin
 select circle_id into v_circle from circle_jail_cases where id=p_case;
 if not found or not public.has_circle_access(v_circle) then raise exception 'Case unavailable'; end if;
 -- Lock Circle before case: competing verdicts can never occupy the jail together.
 perform pg_advisory_xact_lock(hashtextextended(v_circle::text,827));
 select * into v_case from circle_jail_cases where id=p_case for update;
 v_now:=clock_timestamp();
 if v_case.status<>'open' then return v_case; end if;
 if not public.is_circle_member(v_circle,v_case.target_id) then
  v_case.status:='dismissed';
 elsif v_case.closes_at<=v_now then
  v_case.status:='dismissed';
 else
  if p_guilty is not null then
   if not auth.uid()=any(v_case.eligible_ids) then raise exception 'Only the original Circle can vote on this case'; end if;
   v_case.votes:=v_case.votes||jsonb_build_object(auth.uid()::text,p_guilty);
  end if;
  select count(*) filter(where value='true'::jsonb),count(*) filter(where value='false'::jsonb)
  into v_yes,v_no from jsonb_each(v_case.votes);
  v_total:=cardinality(v_case.eligible_ids);
  if v_yes>v_total/2 then
   if exists(select 1 from circle_jail_cases where circle_id=v_circle and status='jailed' and
    (sentenced_until>v_now or (target_id=v_case.target_id and
     resolved_at>v_now-interval '24 hours'))) then
    v_case.status:='dismissed';
   else
    v_case.status:='jailed'; v_case.sentenced_until:=v_now+interval '1 hour';
   end if;
  elsif v_no>=ceil(v_total/2.0) then v_case.status:='dismissed'; end if;
 end if;
 if v_case.status<>'open' then v_case.resolved_at:=v_now; end if;
 update circle_jail_cases set votes=v_case.votes,status=v_case.status,sentenced_until=v_case.sentenced_until,resolved_at=v_case.resolved_at where id=p_case;
 update circle_chat_messages set status=v_case.status,status_until=coalesce(v_case.sentenced_until,v_case.closes_at)
 where interaction_kind='jail' and interaction_id=p_case and status is distinct from v_case.status;
 if v_case.status='jailed' then
  -- Other pending ballots cannot imprison someone immediately after this sentence.
  update circle_jail_cases set status='dismissed',resolved_at=v_now where circle_id=v_circle and status='open';
  update circle_chat_messages m set status='dismissed' from circle_jail_cases c
  where m.interaction_kind='jail' and m.interaction_id=c.id and c.circle_id=v_circle and c.status='dismissed' and m.status='open';
 end if;
 return v_case;
end $$;

revoke all on function public.guard_circle_chat_jail() from public,anon,authenticated;
revoke all on function public.create_circle_jail_case(uuid,uuid,uuid,text,uuid),public.vote_circle_jail_case(uuid,boolean) from public,anon;
grant execute on function public.create_circle_jail_case(uuid,uuid,uuid,text,uuid),public.vote_circle_jail_case(uuid,boolean) to authenticated;
commit;
