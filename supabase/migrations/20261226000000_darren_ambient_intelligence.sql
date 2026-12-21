begin;

-- Existing Circles never opt in implicitly.
alter table public.circles add column if not exists darren_enabled boolean not null default false;

create table public.darren_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  analyze_messages boolean not null default false,
  muted_categories text[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint darren_categories_valid check (muted_categories <@ array['promise','deal','dare','prediction','rumour','verdict']::text[])
);
alter table public.darren_preferences enable row level security;
create policy darren_preferences_self_read on public.darren_preferences for select to authenticated using (user_id=auth.uid());
grant select on public.darren_preferences to authenticated;
grant all on public.darren_preferences to service_role;

create table public.darren_suggestions (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  message_id uuid not null references public.circle_chat_messages(id) on delete cascade,
  category text not null check (category in ('promise','deal','dare','prediction')),
  title text not null check (length(title) between 1 and 160),
  description text not null check (length(description) between 1 and 500),
  subject_id uuid not null references public.profiles(id),
  proposer_id uuid not null references public.profiles(id),
  status text not null default 'awaiting_confirmation' check (status in ('awaiting_confirmation','accepted','declined','dismissed','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  responded_at timestamptz,
  activity_id uuid,
  unique (circle_id,message_id,category)
);
create index darren_suggestions_circle_message on public.darren_suggestions(circle_id,message_id);
create index darren_suggestions_subject_pending on public.darren_suggestions(subject_id,created_at desc) where status='awaiting_confirmation';
alter table public.darren_suggestions enable row level security;
create policy darren_suggestions_member_read on public.darren_suggestions for select to authenticated using (public.has_circle_access(circle_id));
grant select on public.darren_suggestions to authenticated;
grant all on public.darren_suggestions to service_role;

create function public.set_circle_darren(p_circle uuid,p_enabled boolean)
returns void language plpgsql security definer set search_path=public as $$
begin
  update circles set darren_enabled=p_enabled,updated_at=now()
  where id=p_circle and owner_id=auth.uid() and deleted_at is null;
  if not found then raise exception 'Only the Circle owner can change Darren'; end if;
  if not p_enabled then
    update darren_suggestions set status='expired',responded_at=now()
    where circle_id=p_circle and status='awaiting_confirmation';
  end if;
  perform realtime.send(jsonb_build_object('enabled',p_enabled),'darren_setting',
    'circle-chat:'||p_circle::text||':'||(select chat_epoch::text from circles where id=p_circle),true);
end $$;

create function public.dismiss_darren_suggestion(p_id uuid)
returns public.darren_suggestions language plpgsql security definer set search_path=public as $$
declare v_row darren_suggestions;
begin
  select s.* into v_row from darren_suggestions s join circle_chat_messages m on m.id=s.message_id
  where s.id=p_id and m.author_id=auth.uid() and public.has_circle_access(s.circle_id) for update of s;
  if not found or v_row.status<>'awaiting_confirmation' then raise exception 'Suggestion unavailable'; end if;
  update darren_suggestions set status='dismissed',responded_at=now() where id=p_id returning * into v_row;
  perform realtime.send(jsonb_build_object('id',v_row.id,'message_id',v_row.message_id,'status',v_row.status),
    'darren','circle-chat:'||v_row.circle_id::text||':'||(select chat_epoch::text from circles where id=v_row.circle_id),true);
  return v_row;
end $$;

create function public.set_darren_preferences(p_analyze_messages boolean,p_muted_categories text[])
returns public.darren_preferences language plpgsql security definer set search_path=public as $$
declare v_row darren_preferences; v_circle record;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_muted_categories is null or not p_muted_categories <@ array['promise','deal','dare','prediction','rumour','verdict']::text[] then
    raise exception 'Invalid categories';
  end if;
  insert into darren_preferences(user_id,analyze_messages,muted_categories)
  values(auth.uid(),p_analyze_messages,array(select distinct unnest(p_muted_categories)))
  on conflict(user_id) do update set analyze_messages=excluded.analyze_messages,
    muted_categories=excluded.muted_categories,updated_at=now() returning * into v_row;
  if not p_analyze_messages or cardinality(p_muted_categories)>0 then
    update darren_suggestions s set status='dismissed',responded_at=now()
    from circle_chat_messages m where m.id=s.message_id and m.author_id=auth.uid()
      and s.status='awaiting_confirmation'
      and (not p_analyze_messages or s.category=any(p_muted_categories));
  end if;
  for v_circle in select c.id,c.chat_epoch from circles c join circle_members m on m.circle_id=c.id
    where m.user_id=auth.uid() and c.deleted_at is null and c.darren_enabled loop
    perform realtime.send(jsonb_build_object('user_id',auth.uid()),'darren_privacy',
      'circle-chat:'||v_circle.id::text||':'||v_circle.chat_epoch::text,true);
  end loop;
  return v_row;
end $$;

create function public.darren_opted_out_members(p_circle uuid)
returns setof uuid language sql stable security definer set search_path=public as $$
  select m.user_id from circle_members m left join darren_preferences p on p.user_id=m.user_id
  where m.circle_id=p_circle and coalesce(p.analyze_messages,false)=false and public.has_circle_access(p_circle)
$$;

create function public.darren_member_privacy(p_circle uuid)
returns table(user_id uuid,analyze_messages boolean,muted_categories text[])
language sql stable security definer set search_path=public as $$
  select m.user_id,coalesce(p.analyze_messages,false),coalesce(p.muted_categories,'{}'::text[])
  from circle_members m left join darren_preferences p on p.user_id=m.user_id
  where m.circle_id=p_circle and public.has_circle_access(p_circle)
$$;

-- The unique constraint is the concurrency arbiter. The original message and
-- membership are checked in the same transaction that records the claim.
create function public.claim_darren_suggestion(
  p_circle uuid,p_message uuid,p_category text,p_title text,p_description text,p_subject uuid,p_actor uuid
) returns public.darren_suggestions language plpgsql security definer set search_path=public as $$
declare v_message circle_chat_messages; v_row darren_suggestions; v_enabled boolean;
begin
  if auth.role() is distinct from 'service_role' or p_actor is null or not public.is_circle_member(p_circle,p_actor) then raise exception 'Circle unavailable'; end if;
  select darren_enabled into v_enabled from circles where id=p_circle and deleted_at is null;
  if not coalesce(v_enabled,false) then raise exception 'Darren is off in this Circle'; end if;
  if p_category not in ('promise','deal','dare','prediction') then raise exception 'Unsupported activity'; end if;
  if length(btrim(coalesce(p_title,''))) not between 1 and 160 or length(btrim(coalesce(p_description,''))) not between 1 and 500 then
    raise exception 'Invalid suggestion';
  end if;
  select * into v_message from circle_chat_messages where id=p_message and circle_id=p_circle;
  if not found or v_message.interaction_kind is not null or v_message.created_at<now()-interval '24 hours' then
    raise exception 'Message is no longer eligible';
  end if;
  -- Only the trusted claim API may call this RPC. It re-runs the shared engine
  -- against the immutable message, verifies category and participant resolution,
  -- and supplies the result. A second keyword classifier here would disagree
  -- with normalized contractions, clause order and Tanglish spelling variants.
  -- The database remains authoritative for access, consent and the claim race.
  if not exists(select 1 from darren_preferences where user_id=v_message.author_id and
    analyze_messages=true and not p_category=any(muted_categories)) then raise exception 'Author disabled this suggestion'; end if;
  if not public.is_circle_member(p_circle,p_subject) then raise exception 'Choose a Circle member'; end if;
  if exists(select 1 from darren_suggestions where circle_id=p_circle and message_id=p_message and category=p_category) then
    raise exception 'Suggestion already claimed';
  end if;
  if (select count(*) from (select 1 from darren_suggestions where proposer_id=p_actor and created_at>now()-interval '1 hour' limit 11) s)>=10 then
    raise exception 'Take a break before creating more suggestions';
  end if;
  insert into darren_suggestions(circle_id,message_id,category,title,description,subject_id,proposer_id,expires_at)
  values(p_circle,p_message,p_category,left(initcap(p_category)||': '||v_message.body,160),left(v_message.body,500),p_subject,p_actor,now()+interval '24 hours')
  returning * into v_row;
  insert into alerts(recipient_id,actor_id,type,payload)
  values(p_subject,p_actor,'SYSTEM_NOTIFICATION',jsonb_build_object('entityId',v_row.id,
    'message','Darren spotted a '||p_category||' for you to confirm',
    'metadata',jsonb_build_object('circleId',p_circle,'messageId',p_message,'darrenSuggestionId',v_row.id)));
  perform realtime.send(jsonb_build_object('id',v_row.id,'message_id',p_message,'status',v_row.status),
    'darren','circle-chat:'||p_circle::text||':'||(select chat_epoch::text from circles where id=p_circle),true);
  return v_row;
end $$;

-- Final activity creation happens only after the subject explicitly accepts.
create function public.respond_darren_suggestion(p_id uuid,p_accept boolean)
returns public.darren_suggestions language plpgsql security definer set search_path=public as $$
declare v_row darren_suggestions; v_kind text; v_activity uuid; v_name text; v_payload jsonb;
begin
  select * into v_row from darren_suggestions where id=p_id for update;
  if not found or not public.has_circle_access(v_row.circle_id) then raise exception 'Suggestion unavailable'; end if;
  if v_row.subject_id<>auth.uid() then raise exception 'Only the subject may respond'; end if;
  if v_row.status<>'awaiting_confirmation' then raise exception 'Suggestion already resolved'; end if;
  if v_row.expires_at<=now() then
    update darren_suggestions set status='expired',responded_at=now() where id=p_id returning * into v_row;
  elsif not p_accept then
    update darren_suggestions set status='declined',responded_at=now() where id=p_id returning * into v_row;
  else
    if not (select darren_enabled from circles where id=v_row.circle_id and deleted_at is null) then raise exception 'Darren is off in this Circle'; end if;
    update darren_suggestions set status='accepted',responded_at=now() where id=p_id returning * into v_row;
    if v_row.category='dare' then
      insert into dares(creator_id,receiver_id,title,body,status,workflow_state,visibility,circle_id,source_message_id,metadata)
      values(v_row.proposer_id,v_row.subject_id,v_row.title,v_row.description,'ACCEPTED','ACCEPTED','FRIENDS',v_row.circle_id,v_row.message_id,
        jsonb_build_object('darrenSuggestionId',v_row.id,'acceptedBy',auth.uid(),'description',v_row.description))
      returning id into v_activity;
    else
      select coalesce(nullif(display_name,''),username,'Circle member') into v_name from profiles where id=v_row.subject_id;
      v_payload:=case v_row.category
        when 'promise' then jsonb_build_object('promise',v_row.description,'audience','self','dueAt',now()+interval '7 days')
        when 'deal' then jsonb_build_object('scope','self','subject',jsonb_build_object('type','friend','id',v_row.subject_id,'name',v_name),
          'event',v_row.description,'winOutcome','Challenge completed','loseOutcome','Challenge not completed','resolutionDate',now()+interval '7 days')
        when 'prediction' then jsonb_build_object('text',v_row.description,'subject',jsonb_build_object('type','friend','id',v_row.subject_id,'name',v_name),'deadline',now()+interval '7 days')
      end || jsonb_build_object('darrenSuggestionId',v_row.id,'darrenAccepted',true,'acceptedBy',auth.uid(),'darrenProposerId',v_row.proposer_id);
      insert into drama_posts(creator_id,kind,payload,circle_id,source_message_id)
      values(case when v_row.category='promise' then v_row.subject_id else v_row.proposer_id end,
        v_row.category,v_payload,v_row.circle_id,v_row.message_id) returning id into v_activity;
    end if;
    update circle_chat_messages set status='accepted' where interaction_kind=v_row.category and interaction_id=v_activity;
    update darren_suggestions set activity_id=v_activity where id=p_id returning * into v_row;
  end if;
  if v_row.status in ('accepted','declined') and v_row.proposer_id<>v_row.subject_id then
    insert into alerts(recipient_id,actor_id,type,payload)
    values(v_row.proposer_id,auth.uid(),'SYSTEM_NOTIFICATION',jsonb_build_object('entityId',v_row.id,
      'message','Your Darren suggestion was '||v_row.status,
      'metadata',jsonb_build_object('circleId',v_row.circle_id,'messageId',v_row.message_id,'darrenSuggestionId',v_row.id,'activityId',v_row.activity_id)));
  end if;
  perform realtime.send(jsonb_build_object('id',v_row.id,'message_id',v_row.message_id,'status',v_row.status,'activity_id',v_row.activity_id),
    'darren','circle-chat:'||v_row.circle_id::text||':'||(select chat_epoch::text from circles where id=v_row.circle_id),true);
  return v_row;
end $$;

-- An accepted Darren suggestion is the sole exception to the ordinary
-- creator-auth source check: the subject accepts, while the proposer owns the
-- published card. The pending row ties both identities to the source message.
create or replace function public.attach_chat_source() returns trigger language plpgsql security definer set search_path=public as $$
declare v_source circle_chat_messages; v_id uuid; v_kind text;
begin
 if TG_OP='UPDATE' then
   if new.source_message_id is distinct from old.source_message_id then raise exception 'Message source cannot change'; end if;
   return new;
 end if;
 v_id:=nullif(nullif(current_setting('request.headers',true),'')::jsonb->>'x-chat-source-id','')::uuid;
 new.source_message_id:=coalesce(v_id,new.source_message_id);
 if new.source_message_id is null then return new; end if;
 select * into v_source from circle_chat_messages where id=new.source_message_id;
 v_kind:=case TG_TABLE_NAME when 'dares' then 'dare' when 'truths' then 'truth' else to_jsonb(new)->>'kind' end;
 if not found or v_source.circle_id<>new.circle_id then raise exception 'Message unavailable in this Circle'; end if;
 if new.creator_id<>auth.uid() then
   if not exists(select 1 from darren_suggestions s where s.message_id=v_source.id and s.circle_id=new.circle_id
     and s.category=v_kind and s.status='accepted' and s.activity_id is null
     and s.proposer_id=new.creator_id and s.subject_id=auth.uid()) then
     raise exception 'Message source unavailable';
   end if;
 elsif not public.has_circle_access(v_source.circle_id) then
   raise exception 'Message unavailable in this Circle';
 end if;
 return new;
end $$;

create or replace function public.attach_card_source() returns trigger
language plpgsql security definer set search_path=public as $$
declare v_kind text; v_id uuid; v_row jsonb; v_author uuid; v_visibility text; v_thumbnail text; v_preview jsonb;
begin
  if TG_OP='DELETE' then
    delete from card_source_previews where card_table=TG_TABLE_NAME and card_id=old.id;
    return old;
  end if;
  if TG_OP='UPDATE' then
    if new.source_ref is distinct from old.source_ref then raise exception 'Card source cannot change'; end if;
    return new;
  end if;
  if new.source_ref is not null and jsonb_typeof(new.source_ref)<>'object' then raise exception 'Invalid card source'; end if;
  v_kind:=coalesce(new.source_ref->>'kind',case when new.source_message_id is not null then 'message' end);
  v_id:=coalesce((new.source_ref->>'id')::uuid,new.source_message_id);
  if v_kind is null and v_id is null then new.source_ref:=null; return new; end if;
  if not public.has_circle_access(new.circle_id) then raise exception 'Source unavailable'; end if;
  if new.creator_id<>auth.uid() and not exists(select 1 from darren_suggestions s
    where s.message_id=v_id and s.circle_id=new.circle_id and s.status='accepted' and s.activity_id is null
      and s.proposer_id=new.creator_id and s.subject_id=auth.uid() and s.category=to_jsonb(new)->>'kind') then
    raise exception 'Source unavailable';
  end if;
  if v_kind='story' then select to_jsonb(s) into v_row from stories s where id=v_id and expires_at>now();
  elsif v_kind='post' then select to_jsonb(p) into v_row from posts p where id=v_id;
  elsif v_kind='message' then select to_jsonb(m) into v_row from circle_chat_messages m where id=v_id;
  else raise exception 'Invalid card source'; end if;
  if v_row is null or (v_row->>'circle_id')::uuid<>new.circle_id then raise exception 'Source unavailable in this Circle'; end if;
  v_author:=(v_row->>'author_id')::uuid;
  v_visibility:=coalesce(v_row->>'visibility','FRIENDS');
  if v_author<>auth.uid() and (v_visibility='PRIVATE' or (v_visibility='CLOSE_FRIENDS' and not exists(
    select 1 from close_friends where owner_id=v_author and close_friend_id=auth.uid()))) then raise exception 'Source unavailable'; end if;
  if v_kind='message' and new.source_message_id is distinct from v_id then raise exception 'Chat source mismatch'; end if;
  v_thumbnail:=new.source_ref->>'thumbnail';
  if v_thumbnail is not null and (length(v_thumbnail)>65000 or v_thumbnail !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$') then raise exception 'Invalid source cover'; end if;
  v_preview:=jsonb_strip_nulls(jsonb_build_object(
    'author',(select coalesce(nullif(display_name,''),username,'Friend') from profiles where id=v_author),
    'body',left(coalesce(v_row->>'body',''),2000),'createdAt',v_row->>'created_at',
    'expiresAt',v_row->>'expires_at','thumbnail',v_thumbnail,'imagePath',case when v_kind='message' then v_row->>'image_path' end));
  insert into card_source_previews values(TG_TABLE_NAME,new.id,new.circle_id,v_kind,v_id,v_author,v_visibility,v_preview);
  new.source_ref:=jsonb_build_object('kind',v_kind,'id',v_id,'circleId',new.circle_id);
  return new;
end $$;

-- The existing drama invite trigger would request consent a second time.
create or replace function public.invite_drama_participants() returns trigger language plpgsql security definer set search_path=public as $$
declare v_target uuid; v_targets uuid[]:='{}'; v_name text; v_message uuid;
begin
 if new.payload->>'darrenAccepted'='true' and exists(select 1 from darren_suggestions s
   where s.id=(new.payload->>'darrenSuggestionId')::uuid and s.status='accepted'
   and s.activity_id is null and s.subject_id=(new.payload->>'acceptedBy')::uuid
   and (s.proposer_id=new.creator_id or (s.category='promise' and s.subject_id=new.creator_id))
   and s.circle_id=new.circle_id and s.category=new.kind) then
   return null;
 end if;
 if new.kind='prediction' or (new.kind='deal' and new.payload->>'scope'='friend') then
  v_target:=nullif(new.payload->'subject'->>'id','')::uuid;
 elsif new.kind='promise' and new.payload->>'audience'='friend' then
  v_target:=nullif(new.payload->>'targetId','')::uuid;
  if v_target is null then raise exception 'Choose the person receiving this promise'; end if;
 end if;
 if v_target is not null then
  if not public.is_circle_member(new.circle_id,v_target) then raise exception 'Participant is not in this Circle'; end if;
  if v_target<>new.creator_id then v_targets:=array[v_target]; end if;
 elsif (new.kind='deal' and new.payload->>'scope' in ('group','crew')) or (new.kind='promise' and new.payload->>'audience'='crew') then
  select coalesce(array_agg(user_id),'{}') into v_targets from circle_members where circle_id=new.circle_id and user_id<>new.creator_id;
 end if;
 if new.kind in ('deal','promise') then
  insert into drama_confirmations(post_id,user_id) select new.id,unnest(v_targets);
  if cardinality(v_targets)>0 then update circle_chat_messages set status='awaiting confirmation' where interaction_kind=new.kind and interaction_id=new.id; end if;
 end if;
 select coalesce(nullif(display_name,''),username,'Circle member') into v_name from profiles where id=new.creator_id;
 select id into v_message from circle_chat_messages where interaction_kind=new.kind and interaction_id=new.id;
 insert into alerts(recipient_id,actor_id,type,circle_id,payload)
 select target,new.creator_id,'SYSTEM_NOTIFICATION',new.circle_id,jsonb_build_object('entityId',new.id,
 'message',v_name||case when new.kind='prediction' then ' made a prediction about you' else ' needs your confirmation on a '||new.kind end,
 'metadata',jsonb_build_object('interactionKind',new.kind,'interactionId',new.id,'chatMessageId',v_message,'actorName',v_name))
 from unnest(v_targets) target;
 return null;
end $$;

revoke all on function public.set_circle_darren(uuid,boolean),public.set_darren_preferences(boolean,text[]),
  public.darren_opted_out_members(uuid),public.darren_member_privacy(uuid),public.claim_darren_suggestion(uuid,uuid,text,text,text,uuid,uuid),
  public.respond_darren_suggestion(uuid,boolean),public.dismiss_darren_suggestion(uuid) from public,anon,authenticated;
grant execute on function public.set_circle_darren(uuid,boolean),public.set_darren_preferences(boolean,text[]),
  public.darren_opted_out_members(uuid),public.darren_member_privacy(uuid),
  public.respond_darren_suggestion(uuid,boolean),public.dismiss_darren_suggestion(uuid) to authenticated;
grant execute on function public.claim_darren_suggestion(uuid,uuid,text,text,text,uuid,uuid) to service_role;

commit;
