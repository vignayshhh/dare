begin;

-- Some deployments predate the content-boundary migration's prediction link.
-- Make the projection migration self-healing before it reads prediction.event_id.
alter table if exists public.predictions
  add column if not exists event_id uuid;
create index if not exists predictions_event_id_idx on public.predictions(event_id) where event_id is not null;

-- Keep Event activity projections useful after an interaction changes state. The
-- original projection recorded the interaction's title/body, but dropped the
-- authoritative outcome fields, which made After unable to distinguish a
-- confirmed result from an unresolved thread.
create or replace function public.project_circle_event_activity()
returns trigger
language plpgsql
security definer
set search_path=public
as $$
declare
  row jsonb := to_jsonb(new);
  eid uuid;
  sid uuid;
  actor uuid;
  kind text;
  payload jsonb;
  outcome text;
  resolved boolean := false;
begin
  eid := nullif(row->>'event_id','')::uuid;
  if eid is null then return new; end if;
  sid := nullif(row->>'id','')::uuid;
  actor := coalesce(nullif(row->>'author_id','')::uuid, nullif(row->>'creator_id','')::uuid, nullif(row->>'user_id','')::uuid);
  kind := case TG_TABLE_NAME
    when 'posts' then 'moment'
    when 'stories' then 'moment'
    when 'dares' then 'dare'
    when 'truths' then 'truth'
    when 'predictions' then 'prediction'
    when 'drama_posts' then coalesce(row->>'kind','update')
    when 'verdicts' then 'update'
    else 'update'
  end;

  -- These values intentionally mirror the source interaction's authoritative
  -- state. A chapter transition alone must never manufacture a result.
  if TG_TABLE_NAME='dares' then
    outcome := nullif(row->>'status','');
    resolved := outcome in ('COMPLETED','REJECTED','EXPIRED');
  elsif TG_TABLE_NAME='truths' then
    outcome := coalesce(nullif(row->>'answer',''), nullif(row->>'status',''));
    resolved := (row->>'status') = 'ANSWERED' or nullif(row->>'answer','') is not null;
  elsif TG_TABLE_NAME='predictions' then
    outcome := nullif(row->>'verdict','');
    resolved := outcome is not null;
  elsif TG_TABLE_NAME='drama_posts' then
    outcome := nullif(row->>'resolution','');
    resolved := outcome is not null or nullif(row->>'resolved_at','') is not null;
  end if;

  payload := jsonb_build_object(
    'table',TG_TABLE_NAME,
    'title',coalesce(row->>'title',row->>'name',row->>'question'),
    'body',coalesce(row->>'body',row->>'content'),
    'mediaUrl',coalesce(row->>'media_url',(row->'metadata')->>'media_url'),
    'mediaType',coalesce(row->>'media_type',(row->'metadata')->>'media_type'),
    'status',case when resolved then 'resolved' else coalesce(nullif(row->>'status',''),'open') end,
    'outcome',outcome,
    'result',outcome,
    'resolved',resolved,
    'resolvedAt',nullif(row->>'resolved_at',''),
    'submittedAt',nullif(row->>'submitted_at',''),
    'completedAt',nullif(row->>'completed_at',''),
    'answer',nullif(row->>'answer',''),
    'verdict',nullif(row->>'verdict',''),
    'workflowState',nullif(row->>'workflow_state',''),
    'challengerVote',nullif(row->'metadata'->>'challenger_vote',''),
    'proof',jsonb_build_object(
      'mediaUrl',nullif(row->'metadata'->>'proof_media_url',''),
      'mediaType',nullif(row->'metadata'->>'proof_media_type',''),
      'thumbnailUrl',nullif(row->'metadata'->>'proof_thumbnail_url','')
    )
  );
  insert into public.circle_event_activities(event_id,source_kind,source_id,activity_kind,actor_id,chapter,schedule_revision,metadata)
  select eid,TG_TABLE_NAME,sid,kind,actor,public.event_chapter(eid),e.schedule_revision,payload
  from public.circle_events e where e.id=eid
  on conflict(event_id,source_kind,source_id,activity_kind) do update
    set metadata=excluded.metadata, chapter=excluded.chapter, schedule_revision=excluded.schedule_revision;
  return new;
end $$;

-- Existing rows that were linked to an Event before this projection existed
-- receive the same authoritative metadata. This is idempotent and preserves
-- the Event activity identity through postponements and completion.
do $$
declare t text;
begin
  foreach t in array array['posts','stories','dares','truths','predictions','drama_posts','verdicts'] loop
    execute format($sql$
      insert into public.circle_event_activities(event_id,source_kind,source_id,activity_kind,actor_id,chapter,schedule_revision,metadata)
      select x.event_id,%L,x.id,
        case %L when 'posts' then 'moment' when 'stories' then 'moment' when 'dares' then 'dare' when 'truths' then 'truth' when 'predictions' then 'prediction' when 'drama_posts' then coalesce(to_jsonb(x)->>'kind','update') else 'update' end,
        coalesce(nullif(to_jsonb(x)->>'author_id','')::uuid,nullif(to_jsonb(x)->>'creator_id','')::uuid,nullif(to_jsonb(x)->>'user_id','')::uuid),public.event_chapter(x.event_id),e.schedule_revision,
        jsonb_build_object('table',%L,'title',coalesce(to_jsonb(x)->>'title',to_jsonb(x)->>'name',to_jsonb(x)->>'question'),'body',coalesce(to_jsonb(x)->>'body',to_jsonb(x)->>'content'),'status',case when (%L='dares' and to_jsonb(x)->>'status' in ('COMPLETED','REJECTED','EXPIRED')) or (%L='truths' and (to_jsonb(x)->>'status'='ANSWERED' or nullif(to_jsonb(x)->>'answer','') is not null)) or (%L='predictions' and nullif(to_jsonb(x)->>'verdict','') is not null) or (%L='drama_posts' and (nullif(to_jsonb(x)->>'resolution','') is not null or nullif(to_jsonb(x)->>'resolved_at','') is not null)) then 'resolved' else coalesce(to_jsonb(x)->>'status','open') end,'outcome',coalesce(nullif(to_jsonb(x)->>'resolution',''),nullif(to_jsonb(x)->>'verdict',''),nullif(to_jsonb(x)->>'answer',''),case when %L='dares' then to_jsonb(x)->>'status' end),'result',coalesce(nullif(to_jsonb(x)->>'resolution',''),nullif(to_jsonb(x)->>'verdict',''),nullif(to_jsonb(x)->>'answer',''),case when %L='dares' then to_jsonb(x)->>'status' end),'resolved',((%L='dares' and to_jsonb(x)->>'status' in ('COMPLETED','REJECTED','EXPIRED')) or (%L='truths' and (to_jsonb(x)->>'status'='ANSWERED' or nullif(to_jsonb(x)->>'answer','') is not null)) or (%L='predictions' and nullif(to_jsonb(x)->>'verdict','') is not null) or (%L='drama_posts' and (nullif(to_jsonb(x)->>'resolution','') is not null or nullif(to_jsonb(x)->>'resolved_at','') is not null))),'proof',jsonb_build_object('mediaUrl',nullif(to_jsonb(x)->'metadata'->>'proof_media_url',''),'mediaType',nullif(to_jsonb(x)->'metadata'->>'proof_media_type',''),'thumbnailUrl',nullif(to_jsonb(x)->'metadata'->>'proof_thumbnail_url','')))
      from public.%I x join public.circle_events e on e.id=x.event_id
      where x.event_id is not null
      on conflict(event_id,source_kind,source_id,activity_kind) do update set metadata=excluded.metadata,chapter=excluded.chapter,schedule_revision=excluded.schedule_revision
    $sql$,t,t,t,t,t,t,t,t,t,t,t,t,t,t);
  end loop;
end $$;

commit;
