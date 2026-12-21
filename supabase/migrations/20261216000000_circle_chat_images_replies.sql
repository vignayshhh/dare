begin;

alter table public.circle_chat_messages
 add column image_path text,
 add column reply_to_id uuid references public.circle_chat_messages(id),
 add column reply_preview jsonb;
alter table public.circle_chat_messages drop constraint circle_chat_messages_body_check;
alter table public.circle_chat_messages add constraint circle_chat_message_content
 check (length(body) <= 2000 and (length(btrim(body)) > 0 or image_path is not null));
create index circle_chat_image_path on public.circle_chat_messages(image_path) where image_path is not null;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('circle-chat-images','circle-chat-images',false,10485760,array['image/jpeg','image/png','image/webp']);

-- Paths are circle/user/random filename. No caller-supplied public URLs.
create function public.can_read_circle_chat_image(p_path text) returns boolean
language sql stable security definer set search_path=public as $$
 select exists(select 1 from circles c where c.id::text=split_part(p_path,'/',1)
 and public.has_circle_access(c.id) and (
 split_part(p_path,'/',2)=auth.uid()::text or exists(
 select 1 from circle_chat_messages m where m.circle_id=c.id and m.image_path=p_path)))
$$;
revoke all on function public.can_read_circle_chat_image(text) from public,anon;
grant execute on function public.can_read_circle_chat_image(text) to authenticated;
create policy circle_chat_image_read on storage.objects for select to authenticated
 using(bucket_id='circle-chat-images' and public.can_read_circle_chat_image(name));
create policy circle_chat_image_read_boundary on storage.objects as restrictive for select to authenticated
 using(bucket_id<>'circle-chat-images' or public.can_read_circle_chat_image(name));
create policy circle_chat_image_insert on storage.objects for insert to authenticated
 with check(bucket_id='circle-chat-images' and split_part(name,'/',2)=auth.uid()::text
 and exists(select 1 from public.circles c where c.id::text=split_part(storage.objects.name,'/',1) and public.has_circle_access(c.id)));
create policy circle_chat_image_insert_boundary on storage.objects as restrictive for insert to authenticated
 with check(bucket_id<>'circle-chat-images' or (split_part(name,'/',2)=auth.uid()::text
 and exists(select 1 from public.circles c where c.id::text=split_part(storage.objects.name,'/',1) and public.has_circle_access(c.id))));
create policy circle_chat_image_no_overwrite on storage.objects as restrictive for update to authenticated
 using(bucket_id<>'circle-chat-images') with check(bucket_id<>'circle-chat-images');
-- Check references outside message RLS: changing active Circle must not permit
-- deleting a posted photo that is temporarily hidden from the sender's query.
create function public.can_delete_circle_chat_image(p_path text) returns boolean
language sql stable security definer set search_path=public as $$
 select split_part(p_path,'/',2)=auth.uid()::text
 and not exists(select 1 from circle_chat_messages m where m.image_path=p_path)
$$;
revoke all on function public.can_delete_circle_chat_image(text) from public,anon;
grant execute on function public.can_delete_circle_chat_image(text) to authenticated;
create policy circle_chat_image_delete_boundary on storage.objects as restrictive for delete to authenticated
 using(bucket_id<>'circle-chat-images' or public.can_delete_circle_chat_image(name));

-- Keep the old text-only RPC working during rollout. Replies and photos use this RPC.
create function public.send_circle_chat_content(p_id uuid,p_circle uuid,p_body text,p_image_path text default null,p_reply_to uuid default null)
returns public.circle_chat_messages language plpgsql security definer set search_path=public as $$
declare v_row circle_chat_messages; v_source circle_chat_messages; v_name text; v_preview jsonb;
begin
 if auth.uid() is null or not public.has_circle_access(p_circle) then raise exception 'Circle unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,825));
 select * into v_row from circle_chat_messages where id=p_id;
 if found then
  if v_row.author_id<>auth.uid() or v_row.circle_id<>p_circle or v_row.body is distinct from btrim(p_body)
   or v_row.image_path is distinct from p_image_path or v_row.reply_to_id is distinct from p_reply_to then raise exception 'Message ID conflict'; end if;
  return v_row;
 end if;
 if p_body is null or length(btrim(p_body))>2000 or (length(btrim(p_body))=0 and p_image_path is null) then raise exception 'Add a message or photo'; end if;
 if p_image_path is not null and (split_part(p_image_path,'/',1)<>p_circle::text
  or split_part(p_image_path,'/',2)<>auth.uid()::text
  or not exists(select 1 from storage.objects where bucket_id='circle-chat-images' and name=p_image_path and owner_id=auth.uid()::text)) then raise exception 'Photo unavailable'; end if;
 if p_reply_to is not null then
  select * into v_source from circle_chat_messages where id=p_reply_to and circle_id=p_circle;
  if not found then raise exception 'Original message unavailable'; end if;
  v_preview:=jsonb_build_object('id',v_source.id,'author_name',v_source.author_name,'body',left(v_source.body,180),'image_path',v_source.image_path);
 end if;
 if (select count(*) from (select 1 from circle_chat_messages where author_id=auth.uid() and created_at>now()-interval '10 seconds' limit 16) s)>=15 then raise exception 'Slow down a little'; end if;
 select coalesce(nullif(display_name,''),username,'Circle member') into v_name from profiles where id=auth.uid();
 insert into circle_chat_messages(id,circle_id,author_id,author_name,body,image_path,reply_to_id,reply_preview)
 values(p_id,p_circle,auth.uid(),left(v_name,80),btrim(p_body),p_image_path,p_reply_to,v_preview) returning * into v_row;
 return v_row;
end $$;
revoke all on function public.send_circle_chat_content(uuid,uuid,text,text,uuid) from public,anon;
grant execute on function public.send_circle_chat_content(uuid,uuid,text,text,uuid) to authenticated;
commit;
