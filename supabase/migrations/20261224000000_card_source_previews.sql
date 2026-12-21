begin;
-- The maintenance backfill spans Circles. Use the existing administrative guard
-- path for this transaction only; no user data or audience is reassigned.
select set_config('request.jwt.claim.role','service_role',true);

-- Only the tiny reference travels with the feed. Snapshots are read on intent.
alter table public.drama_posts add column source_ref jsonb;
alter table public.truths add column source_ref jsonb;
create table public.card_source_previews (
  card_table text not null check(card_table in ('drama_posts','truths')),
  card_id uuid not null,
  circle_id uuid not null references public.circles(id) on delete cascade,
  kind text not null check(kind in ('story','post','message')),
  source_id uuid not null,
  author_id uuid not null,
  visibility text not null,
  preview jsonb not null,
  primary key(card_table,card_id)
);
create index card_source_original on public.card_source_previews(kind,source_id);
alter table public.card_source_previews enable row level security;
revoke all on public.card_source_previews from public, anon, authenticated;
grant all on public.card_source_previews to service_role;

create function public.attach_card_source() returns trigger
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
  if new.creator_id<>auth.uid() or not public.has_circle_access(new.circle_id) then raise exception 'Source unavailable'; end if;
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
  -- A bounded JPEG cover, never HTML, SVG, an arbitrary remote URL or full media.
  if v_thumbnail is not null and (length(v_thumbnail)>65000 or v_thumbnail !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$') then raise exception 'Invalid source cover'; end if;
  v_preview:=jsonb_strip_nulls(jsonb_build_object(
    'author',(select coalesce(nullif(display_name,''),username,'Friend') from profiles where id=v_author),
    'body',left(coalesce(v_row->>'body',''),2000),'createdAt',v_row->>'created_at',
    'expiresAt',v_row->>'expires_at','thumbnail',v_thumbnail,'imagePath',case when v_kind='message' then v_row->>'image_path' end));
  insert into card_source_previews values(TG_TABLE_NAME,new.id,new.circle_id,v_kind,v_id,v_author,v_visibility,v_preview);
  new.source_ref:=jsonb_build_object('kind',v_kind,'id',v_id,'circleId',new.circle_id);
  return new;
end $$;
revoke all on function public.attach_card_source() from public,anon,authenticated;

-- Backfill existing chat links in one set operation; no per-card client reads.
insert into card_source_previews
select c.card_table,c.id,m.circle_id,'message',m.id,m.author_id,'FRIENDS',
 jsonb_strip_nulls(jsonb_build_object('author',m.author_name,'body',m.body,'createdAt',m.created_at,'imagePath',m.image_path))
from (select 'drama_posts'::text card_table,id,source_message_id from drama_posts where source_message_id is not null
 union all select 'truths',id,source_message_id from truths where source_message_id is not null) c
join circle_chat_messages m on m.id=c.source_message_id;
update public.drama_posts d set source_ref=jsonb_build_object('kind','message','id',d.source_message_id,'circleId',d.circle_id) where source_message_id is not null;
update public.truths d set source_ref=jsonb_build_object('kind','message','id',d.source_message_id,'circleId',d.circle_id) where source_message_id is not null;
create trigger zzz_card_source before insert or update or delete on public.drama_posts for each row execute function public.attach_card_source();
create trigger zzz_card_source before insert or update or delete on public.truths for each row execute function public.attach_card_source();

create function public.get_card_source_preview(p_table text,p_id uuid) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare v card_source_previews; v_card jsonb; v_source jsonb; v_available boolean:=true;
begin
  select * into v from card_source_previews where card_table=p_table and card_id=p_id;
  if not found or not public.has_circle_access(v.circle_id) then return null; end if;
  if p_table='drama_posts' then select to_jsonb(d) into v_card from drama_posts d where id=p_id;
  elsif p_table='truths' then select to_jsonb(t) into v_card from truths t where id=p_id; else return null; end if;
  if v_card is null or (v_card->>'circle_id')::uuid<>v.circle_id then return null; end if;
  if v_card->>'visibility'='PRIVATE' and auth.uid() not in ((v_card->>'creator_id')::uuid,(v_card->>'receiver_id')::uuid) then return null; end if;
  if v.kind='story' then select to_jsonb(s) into v_source from stories s where id=v.source_id;
  elsif v.kind='post' then select to_jsonb(p) into v_source from posts p where id=v.source_id;
  else select to_jsonb(m) into v_source from circle_chat_messages m where id=v.source_id; end if;
  -- Re-check today's audience. A saved preview never broadens a private audience.
  if v.author_id<>auth.uid() and (coalesce(v_source->>'visibility',v.visibility)='PRIVATE' or
    (coalesce(v_source->>'visibility',v.visibility)='CLOSE_FRIENDS' and not exists(select 1 from close_friends where owner_id=v.author_id and close_friend_id=auth.uid()))) then return null; end if;
  if v_source is null then
    if v.kind<>'story' or (v.preview->>'expiresAt')::timestamptz>now() then return null; end if;
    v_available:=false;
  elsif v.kind='story' then v_available:=(v_source->>'expires_at')::timestamptz>now(); end if;
  return v.preview || jsonb_build_object('kind',v.kind,'id',v.source_id,'circleId',v.circle_id,'available',v_available)
    || case when v.kind<>'story' and v_source is not null then jsonb_build_object('body',coalesce(v_source->>'body','')) else '{}'::jsonb end;
end $$;
revoke all on function public.get_card_source_preview(text,uuid) from public,anon;
grant execute on function public.get_card_source_preview(text,uuid) to authenticated;

-- New text-card choices use the same original-message receipt in chat.
alter table public.circle_chat_messages drop constraint if exists circle_chat_messages_interaction_kind_check;
alter table public.circle_chat_messages add constraint circle_chat_messages_interaction_kind_check
 check(interaction_kind is null or interaction_kind in ('dare','truth','prediction','deal','promise','rumour','custom','jail','poll'));
create or replace function public.sync_chat_interaction() returns trigger language plpgsql security definer set search_path=public as $$
declare v_source circle_chat_messages; v_kind text; v_status text; v_data jsonb:=to_jsonb(new);
begin
 if new.source_message_id is null then return null; end if;
 v_kind:=case TG_TABLE_NAME when 'dares' then 'dare' when 'truths' then 'truth' else v_data->>'kind' end;
 if v_kind not in ('dare','truth','prediction','deal','promise','rumour','custom') then return null; end if;
 v_status:=coalesce(v_data->>'workflow_state',v_data->>'status',v_data->>'resolution','open');
 if TG_OP='UPDATE' and v_status=coalesce(to_jsonb(old)->>'workflow_state',to_jsonb(old)->>'status',to_jsonb(old)->>'resolution','open') then return null; end if;
 if TG_OP='INSERT' then
   select * into v_source from circle_chat_messages where id=new.source_message_id;
   insert into circle_chat_messages(circle_id,author_id,author_name,body,source_message_id,interaction_kind,interaction_id,status,status_until)
   select new.circle_id,new.creator_id,left(coalesce(nullif(p.display_name,''),p.username,'Circle member'),80),
    left(coalesce(nullif(v_data->>'body',''),v_data->>'question',v_data->'payload'->>'text',v_data->'payload'->>'event',v_data->'payload'->>'promise',v_data->'payload'->>'statement',v_source.body),240),
    new.source_message_id,v_kind,new.id,v_status,
    coalesce(v_data->'payload'->>'deadline',v_data->'payload'->>'resolutionDate',v_data->'payload'->>'dueAt',v_data->>'expires_at')::timestamptz from profiles p where p.id=new.creator_id;
 else
   update circle_chat_messages set status=v_status where interaction_kind=v_kind and interaction_id=new.id and status is distinct from v_status;
 end if;
 return null;
end $$;

-- Expiry keeps the small cover; deliberately deleting a live story removes it.
create function public.remove_deleted_card_source() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if TG_TABLE_NAME<>'stories' or (to_jsonb(old)->>'expires_at')::timestamptz>now() then
   delete from card_source_previews where source_id=old.id and kind=case TG_TABLE_NAME when 'stories' then 'story' when 'posts' then 'post' else 'message' end;
 end if;
 return old;
end $$;
revoke all on function public.remove_deleted_card_source() from public,anon,authenticated;
create trigger delete_card_source after delete on public.stories for each row execute function public.remove_deleted_card_source();
create trigger delete_card_source after delete on public.posts for each row execute function public.remove_deleted_card_source();
create trigger delete_card_source after delete on public.circle_chat_messages for each row execute function public.remove_deleted_card_source();

-- Retain the final audience when expired media is cleaned up. Otherwise a story
-- made private after card creation could expose its old cover after deletion.
create function public.update_story_source_audience() returns trigger language plpgsql security definer set search_path=public as $$
begin
 update card_source_previews set visibility=new.visibility,
   preview=jsonb_set(preview,'{expiresAt}',to_jsonb(new.expires_at))
 where kind='story' and source_id=new.id;
 return new;
end $$;
revoke all on function public.update_story_source_audience() from public,anon,authenticated;
create trigger update_card_source_audience after update of visibility,expires_at on public.stories
 for each row execute function public.update_story_source_audience();

notify pgrst, 'reload schema';
commit;
