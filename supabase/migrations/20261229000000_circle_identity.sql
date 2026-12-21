begin;

create table public.circle_identity_entries (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  author_id uuid references public.profiles on delete set null,
  kind text not null check(kind in ('profile','avatar','vibe','rule','origin','milestone','bucket','tradition','occurrence','lore')),
  title text not null check(length(title)<=200 and (kind='profile' or length(btrim(title))>0)),
  description text not null default '' check(length(description)<=6000),
  date date,
  frequency text not null default '' check(length(frequency)<=120),
  parent_id uuid references public.circle_identity_entries on delete cascade,
  status text not null default 'active' check(status in ('active','completed','retired')),
  media_path text,
  media_type text not null default '' check(media_type in ('','image','video')),
  created_at timestamptz not null default now(),
  check((kind='occurrence')=(parent_id is not null)),
  check(status='active' or (kind='bucket' and status='completed') or (kind='tradition' and status='retired'))
);
create unique index circle_identity_singleton on public.circle_identity_entries(circle_id,kind) where kind in ('profile','avatar');
create unique index circle_identity_vibe on public.circle_identity_entries(circle_id,lower(btrim(title))) where kind='vibe';
create index circle_identity_history on public.circle_identity_entries(circle_id,id);
create index circle_identity_media on public.circle_identity_entries(media_path) where media_path is not null;

create table public.circle_identity_votes (
  entry_id uuid references public.circle_identity_entries on delete cascade,
  user_id uuid default auth.uid() references public.profiles on delete cascade,
  primary key(entry_id,user_id)
);

alter table public.circle_identity_entries enable row level security;
alter table public.circle_identity_votes enable row level security;
revoke all on public.circle_identity_entries,public.circle_identity_votes from public,anon,authenticated;
grant select on public.circle_identity_entries,public.circle_identity_votes to authenticated;
create policy identity_entry_member_read on public.circle_identity_entries for select to authenticated
using(public.has_circle_access(circle_id));
create policy identity_vote_member_read on public.circle_identity_votes for select to authenticated
using(exists(select 1 from public.circle_identity_entries e where e.id=entry_id));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('circle-identity','circle-identity',false,26214400,array['image/webp','image/jpeg','image/png','video/mp4','video/webm','video/quicktime']);

create function public.circle_identity_file_access(path text) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from circles c where c.id::text=split_part(path,'/',1) and public.has_circle_access(c.id))
$$;
revoke all on function public.circle_identity_file_access(text) from public,anon;
grant execute on function public.circle_identity_file_access(text) to authenticated;
create function public.circle_identity_file_readable(path text) returns boolean language sql stable security definer set search_path=public as $$
  select public.circle_identity_file_access(path) and (split_part(path,'/',2)=auth.uid()::text
    or exists(select 1 from circle_identity_entries where media_path=path))
$$;
revoke all on function public.circle_identity_file_readable(text) from public,anon;
grant execute on function public.circle_identity_file_readable(text) to authenticated;
create policy identity_file_read on storage.objects for select to authenticated
using(bucket_id='circle-identity' and public.circle_identity_file_readable(name));
create policy identity_file_read_boundary on storage.objects as restrictive for select to authenticated
using(bucket_id<>'circle-identity' or public.circle_identity_file_readable(name));
create policy identity_file_create on storage.objects for insert to authenticated
with check(bucket_id='circle-identity' and public.circle_identity_file_access(name) and split_part(name,'/',2)=auth.uid()::text);
create policy identity_file_create_boundary on storage.objects as restrictive for insert to authenticated
with check(bucket_id<>'circle-identity' or (public.circle_identity_file_access(name) and split_part(name,'/',2)=auth.uid()::text));
create policy identity_file_immutable on storage.objects as restrictive for update to authenticated
using(bucket_id<>'circle-identity') with check(bucket_id<>'circle-identity');
-- A published file may have been contributed by another member. Protect it even after switching circles.
create function public.circle_identity_file_removable(path text) returns boolean language sql stable security definer set search_path=public as $$
  select public.circle_identity_file_access(path) and split_part(path,'/',2)=auth.uid()::text and
    not exists(select 1 from circle_identity_entries where media_path=path)
$$;
revoke all on function public.circle_identity_file_removable(text) from public,anon;
grant execute on function public.circle_identity_file_removable(text) to authenticated;
create policy identity_file_delete_boundary on storage.objects as restrictive for delete to authenticated
using(bucket_id<>'circle-identity' or public.circle_identity_file_removable(name));

create function public.save_circle_identity_entry(p_circle uuid,p_id uuid,p_draft jsonb,p_path text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  uid uuid:=auth.uid(); k text:=p_draft->>'kind'; item circle_identity_entries%rowtype;
  mime text; parent uuid; wanted_title text:=btrim(p_draft->>'title');
begin
  if uid is null or public.has_circle_access(p_circle) is not true then raise exception 'Circle access required'; end if;
  -- Serialize singleton creation and edits, including two members starting a blank page.
  perform pg_advisory_xact_lock(hashtextextended(p_circle::text,492));
  if k in ('profile','avatar') then
    select * into item from circle_identity_entries where circle_id=p_circle and kind=k;
  else
    select * into item from circle_identity_entries where id=p_id and circle_id=p_circle;
  end if;
  if item.id is not null and item.kind<>k then raise exception 'Entry type cannot change'; end if;
  if k='occurrence' then
    parent:=coalesce(nullif(p_draft->>'parentId','')::uuid,item.parent_id);
    if not exists(select 1 from circle_identity_entries where id=parent and circle_id=p_circle and kind='tradition'
      and (status='active' or item.id is not null)) then raise exception 'Choose an active tradition'; end if;
  end if;
  if p_path is not null then
    select metadata->>'mimetype' into mime from storage.objects where bucket_id='circle-identity' and name=p_path and owner_id=uid::text;
    if mime is null or split_part(p_path,'/',1)<>p_circle::text or split_part(p_path,'/',2)<>uid::text then
      raise exception 'Media unavailable'; end if;
    if k in ('avatar','profile','origin','tradition') and mime not like 'image/%' then raise exception 'Choose a photo'; end if;
  end if;
  if item.id is null then
    insert into circle_identity_entries(id,circle_id,author_id,kind,title,description,date,frequency,parent_id,status,media_path,media_type)
    values(p_id,p_circle,uid,k,wanted_title,coalesce(p_draft->>'description',''),nullif(p_draft->>'date','')::date,
      coalesce(p_draft->>'frequency',''),parent,coalesce(p_draft->>'status','active'),p_path,coalesce(split_part(mime,'/',1),''));
    return p_id;
  end if;
  update circle_identity_entries set title=wanted_title,description=coalesce(p_draft->>'description',description),
    date=case when p_draft?'date' then nullif(p_draft->>'date','')::date else date end,
    frequency=coalesce(p_draft->>'frequency',frequency),status=coalesce(p_draft->>'status',status),
    media_path=coalesce(p_path,media_path),media_type=coalesce(split_part(mime,'/',1),media_type)
    where id=item.id;
  return item.id;
end $$;

create function public.vote_circle_identity(p_circle uuid,p_entry uuid,p_selected boolean) returns void
language plpgsql security definer set search_path=public as $$
begin
  if public.has_circle_access(p_circle) is not true or not exists(select 1 from circle_identity_entries
    where id=p_entry and circle_id=p_circle and kind in ('vibe','bucket','lore','milestone','origin','occurrence','tradition','rule')) then
    raise exception 'Entry unavailable'; end if;
  if p_selected then insert into circle_identity_votes(entry_id,user_id) values(p_entry,auth.uid()) on conflict do nothing;
  else delete from circle_identity_votes where entry_id=p_entry and user_id=auth.uid(); end if;
end $$;
revoke all on function public.save_circle_identity_entry(uuid,uuid,jsonb,text),public.vote_circle_identity(uuid,uuid,boolean) from public,anon;
grant execute on function public.save_circle_identity_entry(uuid,uuid,jsonb,text),public.vote_circle_identity(uuid,uuid,boolean) to authenticated;
commit;
