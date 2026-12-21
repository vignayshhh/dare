begin;

-- Poll is the product name. Existing verdict rows remain the canonical two-
-- choice vote store while this migration makes new rows explicitly host-bound.
alter table public.verdicts
  add column if not exists host_kind text not null default 'legacy',
  add column if not exists story_id uuid,
  add column if not exists source_story_id uuid,
  add column if not exists chat_message_id uuid references public.circle_chat_messages(id) on delete cascade,
  add column if not exists closes_at timestamptz,
  add column if not exists closed_at timestamptz,
  add column if not exists archived_at timestamptz,
  add column if not exists results_revision bigint not null default 0,
  add column if not exists idempotency_key uuid;

alter table public.verdicts drop constraint if exists verdicts_story_id_fkey;
alter table public.verdicts
  add constraint verdicts_story_id_fkey foreign key (story_id) references public.stories(id) on delete set null;
update public.verdicts set source_story_id=story_id where source_story_id is null and story_id is not null;

alter table public.verdicts
  drop constraint if exists verdicts_host_kind_check,
  drop constraint if exists verdicts_host_identity_check;

alter table public.verdicts
  add constraint verdicts_host_kind_check check (host_kind in ('legacy','story','chat')),
  add constraint verdicts_host_identity_check check (
    (host_kind = 'legacy' and story_id is null and chat_message_id is null)
    or (host_kind = 'story' and chat_message_id is null and closes_at is not null and (
      story_id is not null or (story_id is null and source_story_id is not null and archived_at is not null)
    ))
    or (host_kind = 'chat' and story_id is null and chat_message_id is not null and closes_at is not null)
  );

create unique index if not exists verdicts_one_story_poll
  on public.verdicts(story_id) where story_id is not null;
create unique index if not exists verdicts_one_chat_poll
  on public.verdicts(chat_message_id) where chat_message_id is not null;
create unique index if not exists verdicts_creator_idempotency
  on public.verdicts(author_id, idempotency_key) where idempotency_key is not null;
create index if not exists verdicts_hosted_close
  on public.verdicts(circle_id, closes_at, id) where host_kind in ('story','chat');
create index if not exists verdict_votes_cursor
  on public.verdict_votes(verdict_id, created_at, user_id);

-- Natural Story expiry keeps a light creator-only results record. A voluntary
-- deletion removes the associated poll and votes. This trigger runs before the
-- Story foreign key sets story_id null, so it can make the distinction using
-- the authoritative expiry timestamp.
create or replace function public.archive_or_delete_story_poll()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if old.expires_at <= timezone('utc', now()) then
    update public.verdicts
       set story_id=null, source_story_id=old.id, archived_at=timezone('utc',now()),
           closed_at=coalesce(closed_at, old.expires_at), results_revision=results_revision+1
     where host_kind='story' and story_id=old.id;
  else
    delete from public.verdicts where host_kind='story' and story_id=old.id;
  end if;
  return old;
end $$;
drop trigger if exists stories_archive_or_delete_poll on public.stories;
create trigger stories_archive_or_delete_poll before delete on public.stories
  for each row execute function public.archive_or_delete_story_poll();

-- Circle chat can now carry a compact poll card. The existing global unique
-- interaction pair remains valid because this release deliberately does not
-- permit cross-host sharing of one poll.
alter table public.circle_chat_messages
  drop constraint if exists circle_chat_messages_interaction_kind_check;
alter table public.circle_chat_messages
  add constraint circle_chat_messages_interaction_kind_check
  check (interaction_kind is null or interaction_kind in ('dare','truth','prediction','deal','promise','jail','poll'));

-- This helper performs access checks before deciding whether totals may be
-- projected. It intentionally returns null totals for an open, unvoted viewer.
create or replace function public.get_hosted_poll_projection(p_poll_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v public.verdicts%rowtype;
  v_vote text;
  v_can_results boolean;
  v_is_closed boolean;
  v_story_author uuid;
  v_visibility text;
  v_expires timestamptz;
begin
  select * into v from public.verdicts where id = p_poll_id and host_kind in ('story','chat');
  if not found or not public.has_circle_access(v.circle_id) then raise exception 'Poll unavailable'; end if;

  if v.host_kind = 'story' then
    if v.story_id is null then
      -- Only the creator may read the retained result record after natural expiry.
      if v.author_id <> auth.uid() then raise exception 'Poll unavailable'; end if;
    else
      select author_id,visibility,expires_at into v_story_author,v_visibility,v_expires from public.stories where id=v.story_id;
      if not found then raise exception 'Poll unavailable'; end if;
      if v_story_author <> auth.uid() then
        if v_expires <= timezone('utc',now()) then raise exception 'Poll unavailable'; end if;
        if v_visibility='PRIVATE' then raise exception 'Poll unavailable'; end if;
        if v_visibility='FRIENDS' and not public.are_friends(v_story_author,auth.uid()) then raise exception 'Poll unavailable'; end if;
        if v_visibility='CLOSE_FRIENDS' and not exists(select 1 from public.close_friends cf where cf.owner_id=v_story_author and cf.close_friend_id=auth.uid()) then raise exception 'Poll unavailable'; end if;
      end if;
    end if;
  end if;

  select choice into v_vote from public.verdict_votes
    where verdict_id=v.id and user_id=auth.uid();
  v_is_closed := coalesce(v.closed_at, v.closes_at) <= timezone('utc', now());
  v_can_results := v.author_id = auth.uid() or v_vote is not null or v_is_closed;

  return jsonb_build_object(
    'id',v.id,
    'hostKind',v.host_kind,
    'hostId',case when v.host_kind='story' then v.story_id else v.chat_message_id end,
    'question',v.question,
    'options',jsonb_build_array(jsonb_build_object('id','one','label',v.choice_one_text),jsonb_build_object('id','two','label',v.choice_two_text)),
    'closesAt',v.closes_at,
    'closedAt',case when v_is_closed then coalesce(v.closed_at,v.closes_at) else null end,
    'myVote',v_vote,
    'canVote',not v_is_closed,
    'canSeeResults',v_can_results,
    'results',case when v_can_results then jsonb_build_object('one',v.choice_one_votes,'two',v.choice_two_votes,'total',v.total_votes) else null end,
    'revision',v.results_revision
  );
end $$;

-- Lock the poll then calculate vote deltas. Result totals are returned through
-- the protected projection; callers never need a raw post-mutation row read.
create or replace function public.set_hosted_poll_vote(p_poll_id uuid,p_choice text default null,p_remove boolean default false)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare
  v public.verdicts%rowtype;
  v_old text;
  v_one integer;
  v_two integer;
  v_total integer;
begin
  select * into v from public.verdicts where id=p_poll_id and host_kind in ('story','chat') for update;
  if not found or not public.has_circle_access(v.circle_id) then raise exception 'Poll unavailable'; end if;
  if v.host_kind='chat' and exists(select 1 from public.circle_jail_cases c where c.circle_id=v.circle_id and c.target_id=auth.uid() and c.status='jailed' and c.sentenced_until>timezone('utc',now())) then raise exception 'Jailed members cannot vote'; end if;
  if coalesce(v.closed_at,v.closes_at) <= timezone('utc',now()) then raise exception 'Poll is closed'; end if;
  if not p_remove and p_choice not in ('one','two') then raise exception 'Invalid choice'; end if;

  select choice into v_old from public.verdict_votes where verdict_id=v.id and user_id=auth.uid() for update;
  if p_remove then
    if v_old is null then return public.get_hosted_poll_projection(v.id); end if;
    delete from public.verdict_votes where verdict_id=v.id and user_id=auth.uid();
  elsif v_old is distinct from p_choice then
    insert into public.verdict_votes(verdict_id,user_id,choice) values(v.id,auth.uid(),p_choice)
      on conflict(verdict_id,user_id) do update set choice=excluded.choice,updated_at=timezone('utc',now());
  else
    return public.get_hosted_poll_projection(v.id);
  end if;

  v_one := v.choice_one_votes - case when v_old='one' then 1 else 0 end + case when not p_remove and p_choice='one' then 1 else 0 end;
  v_two := v.choice_two_votes - case when v_old='two' then 1 else 0 end + case when not p_remove and p_choice='two' then 1 else 0 end;
  v_total := greatest(0,v_one)+greatest(0,v_two);
  update public.verdicts set choice_one_votes=greatest(0,v_one),choice_two_votes=greatest(0,v_two),total_votes=v_total,results_revision=results_revision+1,updated_at=timezone('utc',now()) where id=v.id;
  return public.get_hosted_poll_projection(v.id);
end $$;

revoke all on function public.get_hosted_poll_projection(uuid) from public,anon;
revoke all on function public.set_hosted_poll_vote(uuid,text,boolean) from public,anon;
grant execute on function public.get_hosted_poll_projection(uuid),public.set_hosted_poll_vote(uuid,text,boolean) to authenticated;

-- Creation is a single host-bound transaction: no orphan card/message, no raw
-- verdict insert from a browser, and retries return the original projection.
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
revoke all on function public.create_hosted_poll(text,uuid,uuid,text,text,text,timestamptz,uuid),public.close_hosted_poll(uuid) from public,anon;
grant execute on function public.create_hosted_poll(text,uuid,uuid,text,text,text,timestamptz,uuid),public.close_hosted_poll(uuid) to authenticated;

-- API handlers use the service client, whose JWT has no end-user subject.
-- These narrow wrappers establish the already-verified actor for the duration
-- of this transaction before invoking the policy-bearing functions above.
create or replace function public.hosted_poll_projection_for_actor(p_poll_id uuid,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and auth.uid() <> p_actor_id then raise exception 'forbidden'; end if;
 perform set_config('request.jwt.claim.sub',p_actor_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_actor_id)::text,true);
 return public.get_hosted_poll_projection(p_poll_id);
end $$;
create or replace function public.hosted_poll_vote_for_actor(p_poll_id uuid,p_choice text,p_remove boolean,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and auth.uid() <> p_actor_id then raise exception 'forbidden'; end if;
 perform set_config('request.jwt.claim.sub',p_actor_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_actor_id)::text,true);
 return public.set_hosted_poll_vote(p_poll_id,p_choice,p_remove);
end $$;
create or replace function public.hosted_poll_create_for_actor(p_host_kind text,p_host_id uuid,p_circle uuid,p_question text,p_choice_one text,p_choice_two text,p_closes_at timestamptz,p_idempotency_key uuid,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and auth.uid() <> p_actor_id then raise exception 'forbidden'; end if;
 perform set_config('request.jwt.claim.sub',p_actor_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_actor_id)::text,true);
 return public.create_hosted_poll(p_host_kind,p_host_id,p_circle,p_question,p_choice_one,p_choice_two,p_closes_at,p_idempotency_key);
end $$;
create or replace function public.hosted_poll_close_for_actor(p_poll_id uuid,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is not null and auth.uid() <> p_actor_id then raise exception 'forbidden'; end if;
 perform set_config('request.jwt.claim.sub',p_actor_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p_actor_id)::text,true);
 return public.close_hosted_poll(p_poll_id);
end $$;
revoke all on function public.hosted_poll_projection_for_actor(uuid,uuid),public.hosted_poll_vote_for_actor(uuid,text,boolean,uuid),public.hosted_poll_create_for_actor(text,uuid,uuid,text,text,text,timestamptz,uuid,uuid),public.hosted_poll_close_for_actor(uuid,uuid) from public,anon;
grant execute on function public.hosted_poll_projection_for_actor(uuid,uuid),public.hosted_poll_vote_for_actor(uuid,text,boolean,uuid),public.hosted_poll_create_for_actor(text,uuid,uuid,text,text,text,timestamptz,uuid,uuid),public.hosted_poll_close_for_actor(uuid,uuid) to authenticated;

commit;
