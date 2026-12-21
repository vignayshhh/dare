begin;

-- Truth answer publication and audience voting completion are separate.
alter table public.truths
  add column if not exists answered_at timestamptz,
  add column if not exists voting_duration_seconds integer,
  add column if not exists voting_closes_at timestamptz,
  add column if not exists voting_closed_at timestamptz,
  add column if not exists voting_closed_by uuid references public.profiles(id),
  add column if not exists lifecycle_revision bigint not null default 0;
alter table public.truths
  add constraint truths_voting_duration_bounds check (voting_duration_seconds is null or voting_duration_seconds between 3600 and 2592000);
create index if not exists truths_circle_voting_close on public.truths(circle_id, voting_closes_at desc, id desc) where voting_closes_at is not null;

-- Existing published Truths receive their one fresh seven-day window exactly
-- once. answered_at stays stable and never derives from later vote updates.
-- Historical rows can belong to many Circles; this migration runs without a
-- request Circle context, so bypass only user triggers for this bounded
-- in-transaction backfill and restore them immediately afterwards.
alter table public.truths disable trigger user;
update public.truths
   set answered_at=coalesce(answered_at, updated_at, created_at),
       voting_duration_seconds=coalesce(voting_duration_seconds, 604800),
       voting_closes_at=coalesce(voting_closes_at, timezone('utc',now()) + interval '7 days')
 where answer is not null and btrim(answer)<>'' and voting_closed_at is null;
alter table public.truths enable trigger user;

-- Custom cards live in drama_posts. The new fields are null for every other
-- type; server queries calculate lifecycle buckets from them instead of
-- persisting time-derived labels.
alter table public.drama_posts
  add column if not exists closes_at timestamptz,
  add column if not exists closed_at timestamptz,
  add column if not exists closed_by uuid references public.profiles(id),
  add column if not exists lifecycle_revision bigint not null default 0;
create index if not exists drama_custom_close on public.drama_posts(circle_id, closes_at desc, id desc) where kind='custom' and closes_at is not null;
alter table public.drama_posts disable trigger user;
update public.drama_posts
   set closes_at=timezone('utc',now()) + interval '7 days'
 where kind='custom' and closes_at is null and closed_at is null;
alter table public.drama_posts enable trigger user;

-- A successful proof is completion. This supersedes the legacy review RPC and
-- is idempotent for completed rows with identical durable proof media.
create or replace function public.submit_dare_proof_native(p_dare_id uuid, p_media_url text, p_media_type text, p_thumbnail_url text default null, p_actor_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_row public.dares; v_now timestamptz:=timezone('utc',now());
begin
  if coalesce(auth.uid(),p_actor_id) is null or (auth.uid() is not null and p_actor_id is not null and auth.uid()<>p_actor_id) then raise exception 'dare_forbidden'; end if;
  p_actor_id:=coalesce(auth.uid(),p_actor_id);
  if length(btrim(coalesce(p_media_url,'')))=0 or p_media_type not in ('TEXT','PHOTO','VIDEO') then raise exception 'dare_bad_proof'; end if;
  select * into v_row from public.dares where id=p_dare_id for update;
  if not found then raise exception using errcode='P0002',message='dare_not_found'; end if;
  if v_row.receiver_id<>p_actor_id then raise exception using errcode='42501',message='dare_forbidden'; end if;
  if v_row.status='COMPLETED' and v_row.workflow_state='ACCEPTED_REAL' and v_row.metadata->>'proof_media_url'=p_media_url then
    return to_jsonb(v_row) || jsonb_build_object('challenger_id',v_row.creator_id,'description',v_row.body,'state','ACCEPTED_REAL','proof_media_url',p_media_url,'proof_media_type',p_media_type,'proof_thumbnail_url',coalesce(nullif(p_thumbnail_url,''),p_media_url),'completed_at',v_row.completed_at);
  end if;
  if v_row.status<>'ACCEPTED' then raise exception using errcode='P0001',message='dare_not_submittable'; end if;
  update public.dares set status='COMPLETED',workflow_state='ACCEPTED_REAL',submitted_at=v_now,completed_at=v_now,updated_at=v_now,
    metadata=metadata||jsonb_build_object('proof_media_url',p_media_url,'proof_media_type',p_media_type,'proof_thumbnail_url',coalesce(nullif(p_thumbnail_url,''),p_media_url),'no_review_completion',true)
  where id=p_dare_id returning * into v_row;
  insert into public.dare_proofs(dare_id,submitter_id,body,object_path)
  select v_row.id,p_actor_id,'',p_media_url
  where not exists(select 1 from public.dare_proofs p where p.dare_id=v_row.id and p.submitter_id=p_actor_id and p.object_path=p_media_url);
  return to_jsonb(v_row) || jsonb_build_object('challenger_id',v_row.creator_id,'description',v_row.body,'state','ACCEPTED_REAL','proof_media_url',p_media_url,'proof_media_type',p_media_type,'proof_thumbnail_url',coalesce(nullif(p_thumbnail_url,''),p_media_url),'completed_at',v_now);
end $$;

-- Old valid review-state proofs become completed without invoking reward or
-- alert handlers. Rows without a persisted proof remain actionable.
alter table public.dares disable trigger user;
update public.dares d
   set status='COMPLETED',workflow_state='ACCEPTED_REAL',completed_at=coalesce(d.completed_at,d.submitted_at,d.updated_at),
       metadata=d.metadata||jsonb_build_object('no_review_migrated',true)
 where d.workflow_state in ('PROOF_SUBMITTED','UNDER_REVIEW','FRIENDS_VALIDATION')
   and (coalesce(nullif(d.metadata->>'proof_media_url',''),'')<>'' or exists(select 1 from public.dare_proofs p where p.dare_id=d.id and (nullif(p.object_path,'') is not null or nullif(p.body,'') is not null)));
alter table public.dares enable trigger user;

commit;
