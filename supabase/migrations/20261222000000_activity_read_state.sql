-- Activity read state is intentionally separate from a Dare/Truth/Drama lifecycle.
-- It is scoped by Circle so opening one group never clears another group's badge.
create table if not exists public.activity_item_reads (
  user_id uuid not null references public.profiles(id) on delete cascade,
  circle_id uuid not null references public.circles(id) on delete cascade,
  item_key text not null check (length(item_key) between 3 and 80),
  read_at timestamptz not null default now(),
  primary key (user_id, circle_id, item_key)
);
create index if not exists activity_item_reads_circle_user_idx on public.activity_item_reads(circle_id, user_id, read_at desc);
alter table public.activity_item_reads enable row level security;
create policy activity_item_reads_owner on public.activity_item_reads for all to authenticated
  using (user_id = auth.uid() and public.has_circle_access(circle_id))
  with check (user_id = auth.uid() and public.has_circle_access(circle_id));
grant select, insert, update on public.activity_item_reads to authenticated;
