begin;

-- Verdict creation now uses the caller's JWT. The original verdict policies
-- only permitted authenticated reads and service-role writes; the restrictive
-- Circle boundary alone cannot authorize an INSERT.
grant insert on public.verdicts to authenticated;

drop policy if exists verdicts_insert_own_in_circle on public.verdicts;
create policy verdicts_insert_own_in_circle
on public.verdicts for insert to authenticated
with check (
  author_id = (select auth.uid())
  and public.has_circle_access(circle_id)
  and total_votes = 0
  and choice_one_votes = 0
  and choice_two_votes = 0
  and comments_count = 0
);

commit;
