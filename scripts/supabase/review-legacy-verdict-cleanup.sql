-- DARE cutover: reviewed legacy Verdict / Topics cleanup runbook.
-- Inventory-only by default. Do not execute against production without a
-- backup, recorded inventory approval, and confirmation hosted-Poll migrations
-- are live. Story/chat Polls are never eligible: only host_kind='legacy'.

begin read only;

select host_kind, count(*) as poll_count, min(created_at) as oldest_created_at,
       max(created_at) as newest_created_at
from public.verdicts
group by host_kind
order by host_kind;

select v.id, v.author_id, v.created_at, v.story_id, v.chat_message_id,
       v.source_story_id, v.media_url
from public.verdicts v
where v.host_kind = 'legacy'
order by v.created_at asc, v.id asc
limit 200;

-- Must be empty before execution: these rows require repair, not cleanup.
select id, host_kind, story_id, chat_message_id, source_story_id
from public.verdicts
where host_kind = 'legacy'
  and (story_id is not null or chat_message_id is not null or source_story_id is not null);

-- Alert inventory only: never mass-delete unrelated social history.
select type, count(*) as alert_count
from public.alerts
where type in ('VERDICT_RECEIVED', 'VERDICT_VOTED', 'VERDICT_COMMENTED')
group by type
order by type;

rollback;

-- Approved executor template (INTENTIONALLY COMMENTED OUT). At most 250 rows
-- per reviewed transaction; foreign keys remove dependent votes/comments.
--
-- begin;
-- with target as (
--   select id from public.verdicts
--   where host_kind = 'legacy' and story_id is null
--     and chat_message_id is null and source_story_id is null
--   order by created_at asc, id asc limit 250 for update skip locked
-- )
-- delete from public.verdicts v using target
-- where v.id = target.id
-- returning v.id, v.author_id, v.created_at;
-- commit;

-- Optional alert-generation cleanup (also commented by default). Run only
-- after the product owner approves removal of obsolete standalone-Verdict
-- notifications, in batches, and never as a blanket alerts-table deletion.
--
-- begin;
-- with target as (
--   select id from public.alerts
--   where type in ('VERDICT_RECEIVED', 'VERDICT_VOTED', 'VERDICT_COMMENTED')
--   order by created_at asc, id asc limit 250 for update skip locked
-- )
-- delete from public.alerts a using target where a.id = target.id
-- returning a.id, a.type, a.recipient_id, a.created_at;
-- commit;
