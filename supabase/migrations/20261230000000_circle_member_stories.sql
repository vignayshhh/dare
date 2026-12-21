begin;

-- All mutations use the RPCs below. No direct client access to quiz answers or reports.
create table public.circle_member_entries (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check(kind in ('profile','take','relationship','award','question','highlight','milestone')),
  title text not null default '' check(length(title)<=160),
  body text not null default '' check(length(body)<=2000),
  data jsonb not null default '{}' check(jsonb_typeof(data)='object' and octet_length(data::text)<=12000),
  status text not null default 'active' check(status in ('active','pending','confirmed')),
  round date,
  created_at timestamptz not null default now(),
  foreign key(circle_id,author_id) references public.circle_members(circle_id,user_id) on delete cascade,
  foreign key(circle_id,subject_id) references public.circle_members(circle_id,user_id) on delete cascade
);
create index circle_member_entries_circle on public.circle_member_entries(circle_id,created_at);
create unique index circle_member_profile on public.circle_member_entries(circle_id,subject_id) where kind='profile';
create unique index circle_member_take on public.circle_member_entries(circle_id,author_id,subject_id) where kind='take';
create unique index circle_member_relationship on public.circle_member_entries(circle_id,least(author_id,subject_id),greatest(author_id,subject_id),title) where kind='relationship';
create unique index circle_member_nomination on public.circle_member_entries(circle_id,round,subject_id,title) where kind='award';
create table public.circle_member_votes (
  entry_id uuid references public.circle_member_entries on delete cascade,
  user_id uuid references public.profiles on delete cascade, primary key(entry_id,user_id)
);
create table public.circle_member_reactions (
  entry_id uuid references public.circle_member_entries on delete cascade,
  user_id uuid references public.profiles on delete cascade, primary key(entry_id,user_id)
);
create table public.circle_member_answers (
  question_id uuid primary key references public.circle_member_entries on delete cascade,
  answer integer not null check(answer between 0 and 3)
);
create table public.circle_member_attempts (
  question_id uuid references public.circle_member_entries on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  choice integer not null check(choice between 0 and 3), correct boolean not null,
  primary key(question_id,user_id)
);
create table public.circle_member_reports (
  entry_id uuid references public.circle_member_entries on delete cascade,
  reporter_id uuid references public.profiles on delete cascade,
  reason text not null check(length(btrim(reason)) between 1 and 500),
  primary key(entry_id,reporter_id)
);
alter table public.circle_member_entries enable row level security;
alter table public.circle_member_votes enable row level security;
alter table public.circle_member_reactions enable row level security;
alter table public.circle_member_answers enable row level security;
alter table public.circle_member_attempts enable row level security;
alter table public.circle_member_reports enable row level security;
revoke all on public.circle_member_entries,public.circle_member_votes,public.circle_member_reactions,
  public.circle_member_answers,public.circle_member_attempts,public.circle_member_reports from public,anon,authenticated;

create function public.circle_member_entry_visible(e public.circle_member_entries) returns boolean
language sql stable security definer set search_path=public as $$
  select public.has_circle_access(e.circle_id) and (
    (exists(select 1 from circles c where c.id=e.circle_id and c.owner_id=auth.uid()) and exists(select 1 from circle_member_reports r where r.entry_id=e.id)) or (
    (e.kind<>'relationship' or e.status='confirmed' or auth.uid() in (e.author_id,e.subject_id)) and
    (e.kind<>'take' or auth.uid() in (e.author_id,e.subject_id) or not exists(
      select 1 from circle_member_entries p where p.circle_id=e.circle_id and p.kind='profile' and p.subject_id=e.subject_id and p.data->>'takesVisible'='false')) and
    (not exists(select 1 from circle_member_reports r where r.entry_id=e.id and r.reporter_id=auth.uid())
      or exists(select 1 from circles c where c.id=e.circle_id and c.owner_id=auth.uid()))))
$$;
revoke all on function public.circle_member_entry_visible(public.circle_member_entries) from public,anon,authenticated;

create function public.circle_members_snapshot(p_circle uuid) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare result jsonb;
begin
  if public.has_circle_access(p_circle) is not true then raise exception 'Circle access required'; end if;
  with visible as (select e.* from circle_member_entries e where e.circle_id=p_circle and circle_member_entry_visible(e))
  select jsonb_build_object(
    'entries',coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at) from visible e),'[]'::jsonb),
    'votes',coalesce((select jsonb_agg(to_jsonb(v)) from circle_member_votes v join visible e on e.id=v.entry_id
      join circle_members m on m.circle_id=p_circle and m.user_id=v.user_id),'[]'::jsonb),
    'reactions',coalesce((select jsonb_agg(to_jsonb(v)) from circle_member_reactions v join visible e on e.id=v.entry_id
      join circle_members m on m.circle_id=p_circle and m.user_id=v.user_id),'[]'::jsonb),
    'attempts',coalesce((select jsonb_agg(jsonb_build_object('question_id',a.question_id,'user_id',a.user_id,'correct',a.correct,
      'choice',case when a.user_id=auth.uid() or e.subject_id=auth.uid() then a.choice else null end))
      from circle_member_attempts a join visible e on e.id=a.question_id
      join circle_members m on m.circle_id=p_circle and m.user_id=a.user_id),'[]'::jsonb),
    'joined',coalesce((select jsonb_agg(jsonb_build_object('user_id',user_id,'joined_at',created_at)) from circle_members where circle_id=p_circle),'[]'::jsonb),
    'reports',coalesce((select jsonb_agg(to_jsonb(r)) from circle_member_reports r join circle_member_entries e on e.id=r.entry_id
      where e.circle_id=p_circle and exists(select 1 from circles where id=p_circle and owner_id=auth.uid())),'[]'::jsonb),
    'round',date_trunc('month',now() at time zone 'UTC')::date
  ) into result;
  return result;
end $$;

create function public.save_circle_member_entry(p_circle uuid,p_id uuid,p_draft jsonb) returns uuid
language plpgsql security definer set search_path=public as $$
declare
  uid uuid:=auth.uid(); k text:=p_draft->>'kind'; subject uuid:=(p_draft->>'subjectId')::uuid;
  t text:=btrim(coalesce(p_draft->>'title','')); b text:=btrim(coalesce(p_draft->>'body',''));
  d jsonb:=coalesce(p_draft->'data','{}'); old circle_member_entries%rowtype;
  month date:=date_trunc('month',now() at time zone 'UTC')::date; media_path text; mime text;
begin
  if uid is null or public.has_circle_access(p_circle) is not true then raise exception 'Circle access required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_circle::text,611));
  if not exists(select 1 from circle_members where circle_id=p_circle and user_id=subject) then raise exception 'Choose someone in this Circle'; end if;
  select * into old from circle_member_entries where id=p_id;
  if old.id is not null and (old.circle_id<>p_circle or old.author_id<>uid or old.kind<>k or old.subject_id<>subject) then raise exception 'Only edit your own contributions'; end if;
  if k in ('profile','question','highlight','milestone') and subject<>uid then raise exception 'Only edit your own profile'; end if;
  if k in ('take','relationship','award') and subject=uid then raise exception 'Choose another member'; end if;
  if length(t)>160 or length(b)>2000 or jsonb_typeof(d)<>'object' then raise exception 'Please shorten your contribution'; end if;
  if k<>'profile' and t='' then raise exception 'Add a title'; end if;
  if k='profile' then
    select * into old from circle_member_entries where circle_id=p_circle and subject_id=uid and kind='profile';
    -- Whitelist personal fields. Never store a client-supplied owner, award, or history.
    d:=jsonb_build_object('bio',coalesce(d->>'bio',''),'interests',coalesce(d->>'interests',''),
      'personality',coalesce(d->>'personality',''),'obsession',coalesce(d->>'obsession',''),
      'favourites',coalesce(d->>'favourites',''),'bucketList',coalesce(d->>'bucketList',''),'fact',coalesce(d->>'fact',''),
      'awardsOptIn',coalesce((d->>'awardsOptIn')::boolean,false),'takesVisible',coalesce((d->>'takesVisible')::boolean,true));
    if d->>'awardsOptIn'='false' then
      delete from circle_member_entries where circle_id=p_circle and subject_id=uid and kind='award';
    end if;
  elsif k='take' then
    if b='' then raise exception 'Write your take'; end if;
    select * into old from circle_member_entries where circle_id=p_circle and author_id=uid and subject_id=subject and kind='take';
    d:='{}';
  elsif k='relationship' then
    if t not in ('Partners in Crime','Travel Buddies','Best Friends','Go-to People','Study Partners','Favourite Debate Opponents') then raise exception 'Choose a positive relationship label'; end if;
    d:='{}';
  elsif k='award' then
    if t not in ('Funniest member','Best storyteller','Most adventurous','Biggest foodie','Thoughtful friend','Creative spark') then raise exception 'Choose a positive award'; end if;
    if not exists(select 1 from circle_member_entries where circle_id=p_circle and subject_id=subject and kind='profile' and data->>'awardsOptIn'='true') then raise exception 'This member has not opted into awards'; end if;
    if old.id is not null then raise exception 'Nominations cannot be edited'; end if;
    if (select count(*) from circle_member_entries where circle_id=p_circle and author_id=uid and subject_id=subject and kind='award' and round=month)>=2 then raise exception 'Spread the love: nominate someone else this month'; end if;
    d:=jsonb_build_object('occasion',to_char(month,'FMMonth YYYY'));
  elsif k='question' then
    if jsonb_typeof(d->'options') is distinct from 'array' or jsonb_array_length(d->'options')<>4 then raise exception 'Add four possible answers'; end if;
    if exists(select 1 from jsonb_array_elements_text(d->'options') opt where length(btrim(opt)) not between 1 and 160)
      or (select count(distinct lower(btrim(opt))) from jsonb_array_elements_text(d->'options') opt)<>4 then raise exception 'Use four different answers'; end if;
    if (p_draft->>'answer') is null or (p_draft->>'answer')::int not between 0 and 3 then raise exception 'Choose the correct answer'; end if;
    d:=jsonb_build_object('options',d->'options');
    if old.id is null and (select count(*) from circle_member_entries where circle_id=p_circle and subject_id=uid and kind='question')>=10 then raise exception 'Keep your quiz to ten questions'; end if;
  else
    media_path:=nullif(d->>'mediaPath','');
    if media_path is not null then
      if k<>'highlight' then raise exception 'Only highlights can contain media'; end if;
      select metadata->>'mimetype' into mime from storage.objects where bucket_id='circle-member-media' and name=media_path;
      if mime is null or split_part(media_path,'/',1)<>p_circle::text or split_part(media_path,'/',2)<>uid::text then raise exception 'Choose media you uploaded to this circle'; end if;
    end if;
    d:=jsonb_build_object('date',nullif(d->>'date',''),'mediaPath',media_path,'mediaType',split_part(mime,'/',1));
    if d->>'date' is not null and ((d->>'date')::date>current_date or (d->>'date')::date<'1900-01-01') then raise exception 'Choose a real date in the past'; end if;
    if k='milestone' and d->>'date' is null then raise exception 'Add the date this happened'; end if;
  end if;
  p_id:=coalesce(old.id,p_id);
  insert into circle_member_entries(id,circle_id,author_id,subject_id,kind,title,body,data,status,round)
    values(p_id,p_circle,uid,subject,k,t,b,d,case when k='relationship' then 'pending' else 'active' end,case when k='award' then month end)
    on conflict(id) do update set title=excluded.title,body=excluded.body,data=excluded.data,status=excluded.status;
  if k='question' then
    delete from circle_member_attempts where question_id=p_id;
    insert into circle_member_answers values(p_id,(p_draft->>'answer')::int) on conflict(question_id) do update set answer=excluded.answer;
  end if;
  return p_id;
end $$;

create function public.circle_member_action(p_circle uuid,p_action text,p_id uuid,p_value jsonb default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare
  uid uuid:=auth.uid(); e circle_member_entries%rowtype; answer_index int; chosen int;
  month date:=date_trunc('month',now() at time zone 'UTC')::date;
begin
  if uid is null or public.has_circle_access(p_circle) is not true then raise exception 'Circle access required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_circle::text,611));
  select * into e from circle_member_entries where id=p_id and circle_id=p_circle;
  if e.id is null or not circle_member_entry_visible(e) then raise exception 'Contribution unavailable'; end if;
  if p_action='remove' then
    if uid not in (e.author_id,e.subject_id) and not exists(select 1 from circles where id=p_circle and owner_id=uid) then raise exception 'Only the contributor, subject or Circle owner can remove this'; end if;
    if e.kind='profile' then delete from circle_member_entries where circle_id=p_circle and subject_id=e.subject_id and kind='award'; end if;
    delete from circle_member_entries where id=p_id;
  elsif p_action='confirm' then
    if e.kind<>'relationship' or e.subject_id<>uid or e.status<>'pending' then raise exception 'Only the other person can confirm'; end if;
    update circle_member_entries set status='confirmed' where id=p_id;
  elsif p_action='vote' then
    if e.kind<>'award' or e.round<>month or e.subject_id=uid then raise exception 'Choose another member in this month’s awards'; end if;
    if not exists(select 1 from circle_member_entries where circle_id=p_circle and kind='profile' and subject_id=e.subject_id and data->>'awardsOptIn'='true') then raise exception 'This member has opted out'; end if;
    delete from circle_member_votes v using circle_member_entries a where a.id=v.entry_id and a.circle_id=p_circle and a.round=month and a.title=e.title and v.user_id=uid;
    if p_value='true'::jsonb then
      if (select count(*) from circle_member_votes v join circle_member_entries a on a.id=v.entry_id where a.circle_id=p_circle and a.round=month and a.subject_id=e.subject_id and v.user_id=uid)>=2 then raise exception 'Spread the love: vote for someone else this month'; end if;
      insert into circle_member_votes values(p_id,uid);
    end if;
  elsif p_action='react' then
    if e.kind not in ('take','highlight') then raise exception 'This contribution cannot receive reactions'; end if;
    if p_value='true'::jsonb then insert into circle_member_reactions values(p_id,uid) on conflict do nothing;
    else delete from circle_member_reactions where entry_id=p_id and user_id=uid; end if;
  elsif p_action='report' then
    insert into circle_member_reports values(p_id,uid,p_value#>>'{}') on conflict(entry_id,reporter_id) do update set reason=excluded.reason;
  elsif p_action='dismiss_report' then
    if not exists(select 1 from circles where id=p_circle and owner_id=uid) then raise exception 'Only the Circle owner can review reports'; end if;
    delete from circle_member_reports where entry_id=p_id;
  elsif p_action='guess' then
    if e.kind<>'question' or e.subject_id=uid then raise exception 'Play another member’s quiz'; end if;
    chosen:=(p_value#>>'{}')::int;
    if chosen is null or chosen not between 0 and 3 then raise exception 'Choose an answer'; end if;
    select answer into answer_index from circle_member_answers where question_id=p_id;
    insert into circle_member_attempts values(p_id,uid,chosen,chosen=answer_index) on conflict do nothing;
    select choice into chosen from circle_member_attempts where question_id=p_id and user_id=uid;
    return jsonb_build_object('answer',answer_index,'correct',chosen=answer_index,'choice',chosen);
  else raise exception 'Unknown action';
  end if;
  return '{}'::jsonb;
end $$;
revoke all on function public.circle_members_snapshot(uuid),public.save_circle_member_entry(uuid,uuid,jsonb),public.circle_member_action(uuid,text,uuid,jsonb) from public,anon;
grant execute on function public.circle_members_snapshot(uuid),public.save_circle_member_entry(uuid,uuid,jsonb),public.circle_member_action(uuid,text,uuid,jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
  ('circle-member-media','circle-member-media',false,26214400,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);
create function public.circle_member_media_access(path text,operation text) returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from circles c where c.id::text=split_part(path,'/',1) and public.has_circle_access(c.id)) and
    case operation
      when 'insert' then split_part(path,'/',2)=auth.uid()::text
      when 'read' then split_part(path,'/',2)=auth.uid()::text or exists(select 1 from circle_member_entries e where e.data->>'mediaPath'=path and circle_member_entry_visible(e))
      when 'delete' then split_part(path,'/',2)=auth.uid()::text and not exists(select 1 from circle_member_entries e where e.data->>'mediaPath'=path)
      else false end
$$;
revoke all on function public.circle_member_media_access(text,text) from public,anon;
grant execute on function public.circle_member_media_access(text,text) to authenticated;
create policy member_media_read on storage.objects for select to authenticated using(bucket_id='circle-member-media' and circle_member_media_access(name,'read'));
create policy member_media_read_boundary on storage.objects as restrictive for select to authenticated using(bucket_id<>'circle-member-media' or circle_member_media_access(name,'read'));
create policy member_media_insert on storage.objects for insert to authenticated with check(bucket_id='circle-member-media' and circle_member_media_access(name,'insert'));
create policy member_media_insert_boundary on storage.objects as restrictive for insert to authenticated with check(bucket_id<>'circle-member-media' or circle_member_media_access(name,'insert'));
create policy member_media_immutable on storage.objects as restrictive for update to authenticated using(bucket_id<>'circle-member-media') with check(bucket_id<>'circle-member-media');
create policy member_media_delete on storage.objects for delete to authenticated using(bucket_id='circle-member-media' and circle_member_media_access(name,'delete'));
create policy member_media_delete_boundary on storage.objects as restrictive for delete to authenticated using(bucket_id<>'circle-member-media' or circle_member_media_access(name,'delete'));
commit;
