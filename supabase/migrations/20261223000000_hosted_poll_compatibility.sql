begin;

-- Additive compatibility release for environments where the original hosted
-- Poll migration was already recorded before its create/close and server-actor
-- helpers were added. Safe after a fresh 202612180 migration as well.
create or replace function public.create_hosted_poll(
  p_host_kind text,p_host_id uuid,p_circle uuid,p_question text,p_choice_one text,p_choice_two text,
  p_closes_at timestamptz,p_idempotency_key uuid
) returns jsonb language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_story public.stories%rowtype; v_name text; v_close timestamptz; v_message uuid;
begin
 if p_host_kind not in ('story','chat') or not public.has_circle_access(p_circle) then raise exception 'Circle unavailable'; end if;
 if length(btrim(p_question)) not between 1 and 240 or length(btrim(p_choice_one)) not between 1 and 80 or length(btrim(p_choice_two)) not between 1 and 80 or btrim(p_choice_one)=btrim(p_choice_two) then raise exception 'Invalid poll'; end if;
 select id into v_id from public.verdicts where author_id=auth.uid() and idempotency_key=p_idempotency_key;
 if found then return public.get_hosted_poll_projection(v_id); end if;
 v_close:=coalesce(p_closes_at,timezone('utc',now())+interval '24 hours');
 if v_close <= timezone('utc',now()) or v_close > timezone('utc',now())+interval '7 days' then raise exception 'Choose a close time within seven days'; end if;
 if p_host_kind='story' then
   select * into v_story from public.stories where id=p_host_id for update;
   if not found or v_story.author_id<>auth.uid() or v_story.expires_at<=timezone('utc',now()) then raise exception 'Story unavailable'; end if;
   v_close:=least(v_close,v_story.expires_at);
   insert into public.verdicts(author_id,circle_id,question,description,choice_one_text,choice_two_text,media_url,media_type,scope,host_kind,story_id,source_story_id,closes_at,idempotency_key)
   values(auth.uid(),p_circle,btrim(p_question),'',btrim(p_choice_one),btrim(p_choice_two),'','PHOTO','friends','story',p_host_id,p_host_id,v_close,p_idempotency_key) returning id into v_id;
   update public.stories set legacy_payload=coalesce(legacy_payload,'{}'::jsonb)||jsonb_build_object('pollId',v_id) where id=p_host_id;
 else
   if exists(select 1 from public.circle_jail_cases c where c.circle_id=p_circle and c.target_id=auth.uid() and c.status='jailed' and c.sentenced_until>timezone('utc',now())) then raise exception 'Jailed members cannot create polls'; end if;
   select coalesce(nullif(display_name,''),username,'Circle member') into v_name from public.profiles where id=auth.uid();
   insert into public.circle_chat_messages(circle_id,author_id,author_name,body,interaction_kind)
   values(p_circle,auth.uid(),left(v_name,80),btrim(p_question),'poll') returning id into v_message;
   insert into public.verdicts(author_id,circle_id,question,description,choice_one_text,choice_two_text,media_url,media_type,scope,host_kind,chat_message_id,closes_at,idempotency_key)
   values(auth.uid(),p_circle,btrim(p_question),'',btrim(p_choice_one),btrim(p_choice_two),'','PHOTO','friends','chat',v_message,v_close,p_idempotency_key) returning id into v_id;
   update public.circle_chat_messages set interaction_id=v_id where id=v_message;
 end if;
 return public.get_hosted_poll_projection(v_id);
end $$;

create or replace function public.close_hosted_poll(p_poll_id uuid)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare v public.verdicts%rowtype;
begin
 select * into v from public.verdicts where id=p_poll_id and host_kind in ('story','chat') for update;
 if not found or not public.has_circle_access(v.circle_id) or v.author_id<>auth.uid() then raise exception 'Poll unavailable'; end if;
 update public.verdicts set closed_at=coalesce(closed_at,timezone('utc',now())),results_revision=results_revision+1 where id=v.id;
 return public.get_hosted_poll_projection(v.id);
end $$;

create or replace function public.hosted_poll_projection_for_actor(p_poll_id uuid,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and auth.uid()<>p_actor_id then raise exception 'forbidden'; end if;
 perform set_config('request.jwt.claim.sub',p_actor_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_actor_id)::text,true);
 return public.get_hosted_poll_projection(p_poll_id);
end $$;
create or replace function public.hosted_poll_vote_for_actor(p_poll_id uuid,p_choice text,p_remove boolean,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and auth.uid()<>p_actor_id then raise exception 'forbidden'; end if;
 perform set_config('request.jwt.claim.sub',p_actor_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_actor_id)::text,true);
 return public.set_hosted_poll_vote(p_poll_id,p_choice,p_remove);
end $$;
create or replace function public.hosted_poll_create_for_actor(p_host_kind text,p_host_id uuid,p_circle uuid,p_question text,p_choice_one text,p_choice_two text,p_closes_at timestamptz,p_idempotency_key uuid,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and auth.uid()<>p_actor_id then raise exception 'forbidden'; end if;
 perform set_config('request.jwt.claim.sub',p_actor_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_actor_id)::text,true);
 return public.create_hosted_poll(p_host_kind,p_host_id,p_circle,p_question,p_choice_one,p_choice_two,p_closes_at,p_idempotency_key);
end $$;
create or replace function public.hosted_poll_close_for_actor(p_poll_id uuid,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and auth.uid()<>p_actor_id then raise exception 'forbidden'; end if;
 perform set_config('request.jwt.claim.sub',p_actor_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_actor_id)::text,true);
 return public.close_hosted_poll(p_poll_id);
end $$;

revoke all on function public.create_hosted_poll(text,uuid,uuid,text,text,text,timestamptz,uuid),public.close_hosted_poll(uuid) from public,anon;
revoke all on function public.hosted_poll_projection_for_actor(uuid,uuid),public.hosted_poll_vote_for_actor(uuid,text,boolean,uuid),public.hosted_poll_create_for_actor(text,uuid,uuid,text,text,text,timestamptz,uuid,uuid),public.hosted_poll_close_for_actor(uuid,uuid) from public,anon;
grant execute on function public.create_hosted_poll(text,uuid,uuid,text,text,text,timestamptz,uuid),public.close_hosted_poll(uuid) to authenticated;
grant execute on function public.hosted_poll_projection_for_actor(uuid,uuid),public.hosted_poll_vote_for_actor(uuid,text,boolean,uuid),public.hosted_poll_create_for_actor(text,uuid,uuid,text,text,text,timestamptz,uuid,uuid),public.hosted_poll_close_for_actor(uuid,uuid) to authenticated;

commit;
