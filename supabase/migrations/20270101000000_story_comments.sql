create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists story_comments_story_created_idx
  on public.story_comments(story_id, created_at desc, id desc);

alter table public.story_comments enable row level security;

create policy story_comments_read on public.story_comments
  for select to authenticated
  using (exists (select 1 from public.stories s where s.id = story_id));

create policy story_comments_write on public.story_comments
  for insert to authenticated
  with check (
    author_id = auth.uid() and
    exists (select 1 from public.stories s where s.id = story_id and s.expires_at > timezone('utc', now()))
  );

create policy story_comments_delete on public.story_comments
  for delete to authenticated using (author_id = auth.uid());

grant select, insert, delete on public.story_comments to authenticated;
