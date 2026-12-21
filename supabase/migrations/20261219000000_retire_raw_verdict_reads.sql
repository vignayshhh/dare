begin;

-- Hosted Polls expose a viewer-specific projection. Leaving the old broad
-- authenticated table reads in place would let an unvoted member bypass the
-- hidden-results rule through Supabase directly.
drop policy if exists verdicts_authenticated on public.verdicts;
drop policy if exists verdict_votes_authenticated on public.verdict_votes;
drop policy if exists verdict_comments_authenticated on public.verdict_comments;
revoke select on public.verdicts, public.verdict_votes, public.verdict_comments from authenticated;

-- The former standalone Verdict/Topics routes are retired with the screen.
-- Service-role maintenance retains access for the controlled legacy-erasure
-- run; ordinary clients must use the hosted Poll projection/mutations only.
do $$
begin
  if to_regprocedure('public.set_verdict_vote(uuid,text,boolean)') is not null then
    revoke execute on function public.set_verdict_vote(uuid,text,boolean) from authenticated;
  end if;
  if to_regprocedure('public.create_verdict_comment(uuid,text,uuid)') is not null then
    revoke execute on function public.create_verdict_comment(uuid,text,uuid) from authenticated;
  end if;
end $$;

commit;
