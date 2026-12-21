-- Curated Circle memories contain references to original posts, never copied media.
create table if not exists public.circle_memory_albums (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  cover_post_id uuid references public.posts(id) on delete set null,
  visibility text not null default 'circle' check (visibility in ('circle','creator')),
  contribution text not null default 'all' check (contribution in ('all','creator')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists circle_memory_albums_recent on public.circle_memory_albums(circle_id,updated_at desc,id desc);

create table if not exists public.circle_memory_items (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.circle_memory_albums(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  added_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(album_id,post_id)
);
create index if not exists circle_memory_items_album_recent on public.circle_memory_items(album_id,created_at desc,id desc);

create or replace function public.circle_memory_item_guard() returns trigger
language plpgsql security definer set search_path=public as $$
declare album_row public.circle_memory_albums%rowtype; post_circle uuid;
begin
  select * into album_row from public.circle_memory_albums where id=new.album_id;
  if album_row.id is null or not public.has_circle_access(album_row.circle_id) then
    raise exception 'Circle access required';
  end if;
  if album_row.contribution='creator' and album_row.creator_id<>auth.uid() then
    raise exception 'Only the memory creator can add moments';
  end if;
  if album_row.visibility='creator' and album_row.creator_id<>auth.uid() then
    raise exception 'Memory is private';
  end if;
  select p.circle_id into post_circle from public.posts p where p.id=new.post_id;
  if post_circle is distinct from album_row.circle_id then
    raise exception 'Post belongs to another Circle';
  end if;
  -- The Circle read policy permits members to see every shared non-PRIVATE
  -- post, even when they are not globally connected as friends.
  if not exists(select 1 from public.posts p where p.id=new.post_id and
    (p.author_id=auth.uid() or p.visibility<>'PRIVATE')) then
    raise exception 'Original post is not visible';
  end if;
  new.added_by:=auth.uid();
  update public.circle_memory_albums set updated_at=now() where id=new.album_id;
  return new;
end $$;
create trigger circle_memory_item_insert_guard before insert on public.circle_memory_items
for each row execute function public.circle_memory_item_guard();

create or replace function public.circle_memory_album_guard() returns trigger
language plpgsql security definer set search_path=public as $$
declare cover_circle uuid;
begin
  if tg_op='INSERT' then
    new.creator_id:=auth.uid();
  else
    if new.circle_id is distinct from old.circle_id or new.creator_id is distinct from old.creator_id then
      raise exception 'Memory ownership cannot change';
    end if;
  end if;
  if not public.has_circle_access(new.circle_id) then raise exception 'Circle access required'; end if;
  if new.cover_post_id is not null then
    select circle_id into cover_circle from public.posts where id=new.cover_post_id;
    if cover_circle is distinct from new.circle_id then raise exception 'Cover belongs to another Circle'; end if;
  end if;
  new.updated_at:=now();
  return new;
end $$;
create trigger circle_memory_album_write_guard before insert or update on public.circle_memory_albums
for each row execute function public.circle_memory_album_guard();

alter table public.circle_memory_albums enable row level security;
alter table public.circle_memory_items enable row level security;
create policy circle_memory_albums_read on public.circle_memory_albums for select to authenticated
using (public.has_circle_access(circle_id) and (visibility='circle' or creator_id=auth.uid()));
create policy circle_memory_albums_insert on public.circle_memory_albums for insert to authenticated
with check (creator_id=auth.uid() and public.has_circle_access(circle_id));
create policy circle_memory_albums_update on public.circle_memory_albums for update to authenticated
using (creator_id=auth.uid() and public.has_circle_access(circle_id))
with check (creator_id=auth.uid() and public.has_circle_access(circle_id));
create policy circle_memory_albums_delete on public.circle_memory_albums for delete to authenticated
using (creator_id=auth.uid() and public.has_circle_access(circle_id));
create policy circle_memory_items_read on public.circle_memory_items for select to authenticated
using (exists(select 1 from public.circle_memory_albums a where a.id=album_id)
  and exists(select 1 from public.posts p where p.id=post_id));
create policy circle_memory_items_insert on public.circle_memory_items for insert to authenticated
with check (added_by=auth.uid() and exists(select 1 from public.circle_memory_albums a where a.id=album_id
  and public.has_circle_access(a.circle_id) and (a.contribution='all' or a.creator_id=auth.uid())
  and (a.visibility='circle' or a.creator_id=auth.uid())));
create policy circle_memory_items_delete on public.circle_memory_items for delete to authenticated
using (exists(select 1 from public.circle_memory_albums a where a.id=album_id
  and a.creator_id=auth.uid() and public.has_circle_access(a.circle_id)));
grant select,insert,update,delete on public.circle_memory_albums,public.circle_memory_items to authenticated;
grant all on public.circle_memory_albums,public.circle_memory_items to service_role;

create or replace function public.create_circle_memory(
  p_circle uuid, p_title text, p_description text, p_visibility text,
  p_contribution text, p_cover_post uuid, p_post_ids uuid[]
) returns uuid language plpgsql security definer set search_path=public as $$
declare album_id uuid; post_id uuid;
begin
  if auth.uid() is null or not public.has_circle_access(p_circle) then
    raise exception 'Circle access required';
  end if;
  if coalesce(array_length(p_post_ids,1),0)>100 then raise exception 'Too many moments at once'; end if;
  insert into public.circle_memory_albums(circle_id,creator_id,title,description,cover_post_id,visibility,contribution)
  values(p_circle,auth.uid(),p_title,coalesce(p_description,''),p_cover_post,p_visibility,p_contribution)
  returning id into album_id;
  for post_id in select distinct unnest(coalesce(p_post_ids,array[]::uuid[])) loop
    insert into public.circle_memory_items(album_id,post_id,added_by)
    values(album_id,post_id,auth.uid());
  end loop;
  return album_id;
end $$;
revoke all on function public.create_circle_memory(uuid,text,text,text,text,uuid,uuid[]) from public;
grant execute on function public.create_circle_memory(uuid,text,text,text,text,uuid,uuid[]) to authenticated,service_role;

-- One bounded read returns album cards with an exact count of items the caller
-- is allowed to see. Album detail items are fetched separately in pages.
create or replace function public.list_circle_memory_albums(
  p_circle uuid, p_limit integer default 30, p_offset integer default 0
) returns table (
  id uuid, circle_id uuid, creator_id uuid, title text, description text,
  cover_post_id uuid, visibility text, contribution text,
  created_at timestamptz, updated_at timestamptz,
  item_count bigint, fallback_post_id uuid
) language sql stable security invoker set search_path=public as $$
  select a.id, a.circle_id, a.creator_id, a.title, a.description,
    a.cover_post_id, a.visibility, a.contribution, a.created_at, a.updated_at,
    (select count(*) from public.circle_memory_items i where i.album_id=a.id),
    (select i.post_id from public.circle_memory_items i
      join public.posts p on p.id=i.post_id
      where i.album_id=a.id and (
        nullif(p.metadata->>'media_url','') is not null or
        nullif(p.metadata->>'media_urls','') is not null
      ) order by i.created_at desc, i.id desc limit 1)
  from public.circle_memory_albums a
  where a.circle_id=p_circle
  order by a.updated_at desc, a.id desc
  limit least(greatest(coalesce(p_limit,30),1),50)
  offset greatest(coalesce(p_offset,0),0)
$$;
revoke all on function public.list_circle_memory_albums(uuid,integer,integer) from public;
grant execute on function public.list_circle_memory_albums(uuid,integer,integer) to authenticated,service_role;
