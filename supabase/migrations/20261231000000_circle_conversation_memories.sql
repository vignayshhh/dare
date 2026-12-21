-- Conversations join the existing post based memories without copying chat text or media.
create table public.circle_memory_conversations (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  album_id uuid references public.circle_memory_albums(id) on delete cascade,
  kind text not null check (kind in ('conversation', 'inside_joke')),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint circle_memory_destination check ((kind = 'conversation' and album_id is not null) or (kind = 'inside_joke' and album_id is null))
);
create index circle_memory_conversations_album on public.circle_memory_conversations(album_id, updated_at desc, id desc);
create index circle_memory_conversations_jokes on public.circle_memory_conversations(circle_id, updated_at desc, id desc) where kind = 'inside_joke';

create table public.circle_memory_message_refs (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.circle_memory_conversations(id) on delete cascade,
  message_id uuid references public.circle_chat_messages(id) on delete set null,
  original_seq bigint not null,
  original_created_at timestamptz not null,
  added_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (conversation_id, message_id),
  unique (conversation_id, original_seq)
);
create index circle_memory_message_refs_order on public.circle_memory_message_refs(conversation_id, original_seq);

create table public.circle_memory_conversation_posts (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.circle_memory_conversations(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  added_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (conversation_id, post_id)
);
create index circle_memory_conversation_posts_recent on public.circle_memory_conversation_posts(conversation_id, created_at desc);

alter table public.circle_memory_conversations enable row level security;
alter table public.circle_memory_message_refs enable row level security;
alter table public.circle_memory_conversation_posts enable row level security;

create policy circle_memory_conversations_read on public.circle_memory_conversations for select to authenticated
using (public.has_circle_access(circle_id) and (album_id is null or exists (
  select 1 from public.circle_memory_albums a where a.id = album_id
  and a.circle_id = circle_id and (a.visibility = 'circle' or a.creator_id = auth.uid())
)));
create policy circle_memory_conversations_update on public.circle_memory_conversations for update to authenticated
using (creator_id = auth.uid() and public.has_circle_access(circle_id))
with check (creator_id = auth.uid() and public.has_circle_access(circle_id));
create policy circle_memory_conversations_delete on public.circle_memory_conversations for delete to authenticated
using (public.has_circle_access(circle_id) and (creator_id = auth.uid() or exists (
  select 1 from public.circle_memory_albums a where a.id = album_id and a.creator_id = auth.uid()
)));
create policy circle_memory_refs_read on public.circle_memory_message_refs for select to authenticated
using (exists (select 1 from public.circle_memory_conversations c where c.id = conversation_id));
create policy circle_memory_refs_delete on public.circle_memory_message_refs for delete to authenticated
using (exists (select 1 from public.circle_memory_conversations c
  where c.id = conversation_id and public.has_circle_access(c.circle_id)
  and (added_by = auth.uid() or c.creator_id = auth.uid())));
create policy circle_memory_conversation_posts_read on public.circle_memory_conversation_posts for select to authenticated
using (exists (select 1 from public.circle_memory_conversations c where c.id = conversation_id)
  and exists (select 1 from public.posts p where p.id = post_id));
create policy circle_memory_conversation_posts_delete on public.circle_memory_conversation_posts for delete to authenticated
using (exists (select 1 from public.circle_memory_conversations c
  where c.id = conversation_id and public.has_circle_access(c.circle_id)
  and (added_by = auth.uid() or c.creator_id = auth.uid())));

grant select, delete on public.circle_memory_conversations to authenticated;
grant update (title, description) on public.circle_memory_conversations to authenticated;
grant select, delete on public.circle_memory_message_refs, public.circle_memory_conversation_posts to authenticated;
grant all on public.circle_memory_conversations, public.circle_memory_message_refs, public.circle_memory_conversation_posts to service_role;

-- Circle and creator identity are immutable; a dedicated RPC moves collections.
create function public.guard_circle_memory_conversation_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.circle_id is distinct from old.circle_id
    or new.kind is distinct from old.kind or new.creator_id is distinct from old.creator_id then
    raise exception 'Memory ownership cannot change';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger guard_circle_memory_conversation_update before update on public.circle_memory_conversations
for each row execute function public.guard_circle_memory_conversation_update();

-- One atomic save covers a new collection, an existing collection, an inside joke,
-- or a contribution to an existing conversation. The original rows remain the source of truth.
create function public.save_circle_memory_conversation(
  p_circle uuid, p_kind text, p_album uuid, p_new_album_title text,
  p_new_album_description text, p_conversation uuid, p_title text,
  p_description text, p_message_ids uuid[], p_post_ids uuid[]
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_album public.circle_memory_albums%rowtype; v_conversation public.circle_memory_conversations%rowtype;
  v_message public.circle_chat_messages%rowtype; v_post public.posts%rowtype;
  v_id uuid; v_count integer := 0; v_post_count integer := 0;
begin
  if auth.uid() is null or not public.has_circle_access(p_circle) then raise exception 'Circle access required'; end if;
  if p_kind not in ('conversation', 'inside_joke') then raise exception 'Invalid memory type'; end if;
  if cardinality(coalesce(p_message_ids, array[]::uuid[])) not between 1 and 60 then raise exception 'Select 1 to 60 messages'; end if;
  if cardinality(coalesce(p_post_ids, array[]::uuid[])) > 12 then raise exception 'Too many related posts'; end if;

  if p_conversation is not null then
    select * into v_conversation from public.circle_memory_conversations where id = p_conversation and circle_id = p_circle;
    if not found or v_conversation.kind <> p_kind then raise exception 'Memory unavailable'; end if;
    if v_conversation.album_id is not null then
      select * into v_album from public.circle_memory_albums where id = v_conversation.album_id;
      if v_album.visibility = 'creator' and v_album.creator_id <> auth.uid() then raise exception 'Memory is private'; end if;
      if v_album.contribution = 'creator' and v_album.creator_id <> auth.uid() then raise exception 'Only the creator can contribute'; end if;
    end if;
    v_id := v_conversation.id;
  else
    if p_kind = 'conversation' then
      if p_album is not null and nullif(btrim(coalesce(p_new_album_title, '')), '') is not null then raise exception 'Choose one destination'; end if;
      if p_album is null then
        if char_length(btrim(coalesce(p_new_album_title, ''))) not between 1 and 100
          or char_length(coalesce(p_new_album_description, '')) > 500 then raise exception 'Invalid collection details'; end if;
        insert into public.circle_memory_albums(circle_id, creator_id, title, description, visibility, contribution)
        values (p_circle, auth.uid(), btrim(p_new_album_title), coalesce(p_new_album_description, ''), 'circle', 'all')
        returning * into v_album;
      else
        select * into v_album from public.circle_memory_albums where id = p_album and circle_id = p_circle;
        if not found then raise exception 'Collection unavailable'; end if;
        if v_album.visibility = 'creator' and v_album.creator_id <> auth.uid() then raise exception 'Collection is private'; end if;
        if v_album.contribution = 'creator' and v_album.creator_id <> auth.uid() then raise exception 'Only the creator can contribute'; end if;
      end if;
    end if;
    if char_length(btrim(coalesce(p_title, ''))) not between 1 and 100
      or char_length(coalesce(p_description, '')) > 500 then raise exception 'Invalid memory details'; end if;
    insert into public.circle_memory_conversations(circle_id, album_id, kind, title, description, creator_id)
    values (p_circle, case when p_kind = 'conversation' then v_album.id else null end,
      p_kind, btrim(p_title), coalesce(p_description, ''), auth.uid()) returning * into v_conversation;
    v_id := v_conversation.id;
  end if;

  for v_message in select m.* from public.circle_chat_messages m
    where m.id = any(p_message_ids) and m.circle_id = p_circle order by m.seq loop
    insert into public.circle_memory_message_refs(conversation_id, message_id, original_seq, original_created_at, added_by)
    values (v_id, v_message.id, v_message.seq, v_message.created_at, auth.uid())
    on conflict do nothing;
    v_count := v_count + 1;
  end loop;
  if v_count <> (select count(distinct x) from unnest(p_message_ids) x) then raise exception 'A selected message is unavailable'; end if;

  for v_post in select p.* from public.posts p where p.id = any(coalesce(p_post_ids, array[]::uuid[])) and p.circle_id = p_circle loop
    if v_post.author_id <> auth.uid() and coalesce(v_post.visibility, 'PRIVATE') = 'PRIVATE' then raise exception 'A related post is private'; end if;
    insert into public.circle_memory_conversation_posts(conversation_id, post_id, added_by)
    values (v_id, v_post.id, auth.uid()) on conflict do nothing;
    v_post_count := v_post_count + 1;
  end loop;
  if v_post_count <> (select count(distinct x) from unnest(coalesce(p_post_ids, array[]::uuid[])) x) then raise exception 'A related post is unavailable'; end if;
  update public.circle_memory_conversations set updated_at = now() where id = v_id;
  if v_conversation.album_id is not null then update public.circle_memory_albums set updated_at = now() where id = v_conversation.album_id; end if;
  return v_id;
end $$;
revoke all on function public.save_circle_memory_conversation(uuid,text,uuid,text,text,uuid,text,text,uuid[],uuid[]) from public, anon;
grant execute on function public.save_circle_memory_conversation(uuid,text,uuid,text,text,uuid,text,text,uuid[],uuid[]) to authenticated, service_role;

create function public.list_circle_memory_conversations(
  p_circle uuid, p_kind text, p_album uuid default null, p_limit integer default 30,
  p_offset integer default 0, p_search text default null
) returns table (
  id uuid, circle_id uuid, album_id uuid, kind text, title text, description text,
  creator_id uuid, created_at timestamptz, updated_at timestamptz,
  message_count bigint, first_at timestamptz, last_at timestamptz, preview jsonb
) language sql stable security invoker set search_path = public as $$
  select c.id, c.circle_id, c.album_id, c.kind, c.title, c.description,
    c.creator_id, c.created_at, c.updated_at,
    (select count(*) from public.circle_memory_message_refs r where r.conversation_id = c.id),
    (select min(r.original_created_at) from public.circle_memory_message_refs r where r.conversation_id = c.id),
    (select max(r.original_created_at) from public.circle_memory_message_refs r where r.conversation_id = c.id),
    (select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'author_id', m.author_id, 'author_name', m.author_name,
      'body', m.body, 'image_path', m.image_path, 'reply_preview', m.reply_preview,
      'interaction_kind', m.interaction_kind, 'created_at', m.created_at,
      'original_created_at', sample.original_created_at, 'original_seq', sample.original_seq
    ) order by sample.original_seq), '[]'::jsonb)
      from (select r.message_id, r.original_seq, r.original_created_at
        from public.circle_memory_message_refs r where r.conversation_id = c.id
        order by r.original_seq limit 3) sample
      left join public.circle_chat_messages m on m.id = sample.message_id)
    from public.circle_memory_conversations c
    where c.circle_id = p_circle and c.kind = p_kind
      and (p_kind = 'inside_joke' or c.album_id = p_album)
      and (nullif(btrim(coalesce(p_search, '')), '') is null
        or c.title ilike '%' || btrim(p_search) || '%'
        or c.description ilike '%' || btrim(p_search) || '%')
    order by c.updated_at desc, c.id desc
    limit least(greatest(coalesce(p_limit, 30), 1), 50)
    offset greatest(coalesce(p_offset, 0), 0)
$$;
revoke all on function public.list_circle_memory_conversations(uuid,text,uuid,integer,integer,text) from public, anon;
grant execute on function public.list_circle_memory_conversations(uuid,text,uuid,integer,integer,text) to authenticated, service_role;

create function public.move_circle_memory_conversation(p_conversation uuid, p_album uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_memory public.circle_memory_conversations%rowtype; v_target public.circle_memory_albums%rowtype;
begin
  select * into v_memory from public.circle_memory_conversations where id = p_conversation;
  if not found or v_memory.kind <> 'conversation' or v_memory.creator_id <> auth.uid()
    or not public.has_circle_access(v_memory.circle_id) then raise exception 'Conversation unavailable'; end if;
  select * into v_target from public.circle_memory_albums where id = p_album and circle_id = v_memory.circle_id;
  if not found or (v_target.visibility = 'creator' and v_target.creator_id <> auth.uid())
    or (v_target.contribution = 'creator' and v_target.creator_id <> auth.uid()) then raise exception 'Collection unavailable'; end if;
  update public.circle_memory_conversations set album_id = p_album where id = p_conversation;
  update public.circle_memory_albums set updated_at = now() where id in (v_memory.album_id, p_album);
end $$;
revoke all on function public.move_circle_memory_conversation(uuid,uuid) from public, anon;
grant execute on function public.move_circle_memory_conversation(uuid,uuid) to authenticated, service_role;

-- Existing albums now count both media posts and saved conversation chapters.
create or replace function public.list_circle_memory_albums(
  p_circle uuid, p_limit integer default 30, p_offset integer default 0
) returns table (
  id uuid, circle_id uuid, creator_id uuid, title text, description text,
  cover_post_id uuid, visibility text, contribution text,
  created_at timestamptz, updated_at timestamptz,
  item_count bigint, fallback_post_id uuid
) language sql stable security invoker set search_path = public as $$
  select a.id, a.circle_id, a.creator_id, a.title, a.description,
    a.cover_post_id, a.visibility, a.contribution, a.created_at, a.updated_at,
    (select count(*) from public.circle_memory_items i where i.album_id = a.id)
      + (select count(*) from public.circle_memory_conversations c where c.album_id = a.id),
    (select i.post_id from public.circle_memory_items i join public.posts p on p.id = i.post_id
      where i.album_id = a.id and (nullif(p.metadata->>'media_url','') is not null or
      nullif(p.metadata->>'media_urls','') is not null)
      order by i.created_at desc, i.id desc limit 1)
  from public.circle_memory_albums a where a.circle_id = p_circle
  order by a.updated_at desc, a.id desc
  limit least(greatest(coalesce(p_limit,30),1),50) offset greatest(coalesce(p_offset,0),0)
$$;

-- A contributor can remove their own post from a collaborative collection.
create policy circle_memory_items_delete_own on public.circle_memory_items for delete to authenticated
using (added_by = auth.uid() and exists (select 1 from public.circle_memory_albums a
  where a.id = album_id and public.has_circle_access(a.circle_id)));

-- One lightweight reaction per member and message for the new chat action menu.
create table public.circle_chat_reactions (
  message_id uuid not null references public.circle_chat_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (emoji in ('❤️','😂','🔥','🥹','👏','😮')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);
create index circle_chat_reactions_message on public.circle_chat_reactions(message_id);
alter table public.circle_chat_reactions enable row level security;
create policy circle_chat_reactions_read on public.circle_chat_reactions for select to authenticated
using (exists (select 1 from public.circle_chat_messages m where m.id = message_id and public.has_circle_access(m.circle_id)));
grant select on public.circle_chat_reactions to authenticated;
grant all on public.circle_chat_reactions to service_role;

create function public.toggle_circle_chat_reaction(p_message uuid, p_emoji text)
returns void language plpgsql security definer set search_path = public as $$
declare v_circle uuid; v_existing text;
begin
  if p_emoji not in ('❤️','😂','🔥','🥹','👏','😮') then raise exception 'Unsupported reaction'; end if;
  select circle_id into v_circle from public.circle_chat_messages where id = p_message;
  if v_circle is null or not public.has_circle_access(v_circle) then raise exception 'Message unavailable'; end if;
  select emoji into v_existing from public.circle_chat_reactions where message_id = p_message and user_id = auth.uid() for update;
  if v_existing = p_emoji then
    delete from public.circle_chat_reactions where message_id = p_message and user_id = auth.uid();
  else
    insert into public.circle_chat_reactions(message_id, user_id, emoji)
    values (p_message, auth.uid(), p_emoji)
    on conflict (message_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
end $$;
revoke all on function public.toggle_circle_chat_reaction(uuid,text) from public, anon;
grant execute on function public.toggle_circle_chat_reaction(uuid,text) to authenticated, service_role;

create function public.broadcast_circle_chat_reaction() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_message uuid; v_circle uuid; v_epoch uuid;
begin
  v_message := case when tg_op = 'DELETE' then old.message_id else new.message_id end;
  select c.id, c.chat_epoch into v_circle, v_epoch from public.circle_chat_messages m
    join public.circles c on c.id = m.circle_id where m.id = v_message;
  if v_circle is not null then
    perform realtime.send(jsonb_build_object('message_id', v_message), 'reaction',
      'circle-chat:' || v_circle::text || ':' || v_epoch::text, true);
  end if;
  return null;
end $$;
create trigger circle_chat_reaction_broadcast after insert or update or delete on public.circle_chat_reactions
for each row execute function public.broadcast_circle_chat_reaction();
