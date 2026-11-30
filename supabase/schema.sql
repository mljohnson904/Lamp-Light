-- Lamp & Light database setup. Paste into Supabase: SQL Editor -> New query -> Run.
-- Safe to run more than once.

-- 1) Each person's app data (notes, prayers, progress, settings), one row per account.
create table if not exists public.user_data (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
drop policy if exists "read own data"   on public.user_data;
drop policy if exists "insert own data" on public.user_data;
drop policy if exists "update own data" on public.user_data;
drop policy if exists "delete own data" on public.user_data;
create policy "read own data"   on public.user_data for select using (auth.uid() = user_id);
create policy "insert own data" on public.user_data for insert with check (auth.uid() = user_id);
create policy "update own data" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own data" on public.user_data for delete using (auth.uid() = user_id);

-- 2) Shared study guides for books people add. Written once per book, reused by everyone.
--    Only the server (guide-writing function) can add or change these; signed-in users can read them.
create table if not exists public.book_guides (
  book_key   text primary key,             -- normalized "title|author"
  title      text not null,
  author     text not null,
  guide      jsonb,                        -- same shape as the app's built-in guides
  status     text not null default 'ai',   -- 'ai' | 'reviewed' | 'unknown'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.book_guides enable row level security;
drop policy if exists "signed-in users read guides" on public.book_guides;
create policy "signed-in users read guides" on public.book_guides for select to authenticated using (true);

-- 3) "Report a problem" on a guide.
create table if not exists public.guide_reports (
  id         bigint generated always as identity primary key,
  book_key   text not null,
  user_id    uuid references auth.users(id) on delete set null default auth.uid(),
  message    text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.guide_reports enable row level security;
drop policy if exists "signed-in users can report" on public.guide_reports;
create policy "signed-in users can report" on public.guide_reports for insert to authenticated with check (user_id = auth.uid());

-- 4) Table access for the app (needed when "Grant API access to new tables automatically" is off).
--    Row Level Security above still limits each person to their own rows.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.user_data to authenticated;
grant select on public.book_guides to authenticated;
grant insert on public.guide_reports to authenticated;
grant all on public.user_data, public.book_guides, public.guide_reports to service_role;

-- 5) Guide requests: when someone adds a book that has no written guide yet.
--    One row per person per book, so the counts show real demand.
create table if not exists public.book_requests (
  id         bigint generated always as identity primary key,
  title_key  text not null,               -- normalized title, used to match guides
  title      text not null,
  author     text not null default '',
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (title_key, user_id)
);
alter table public.book_requests enable row level security;
drop policy if exists "signed-in users request guides" on public.book_requests;
create policy "signed-in users request guides" on public.book_requests for insert to authenticated with check (user_id = auth.uid());
grant insert on public.book_requests to authenticated;
grant all on public.book_requests to service_role;

-- To see what to write next, run this in the SQL Editor:
--   select title, author, count(*) as requests, min(created_at) as first_requested
--   from public.book_requests group by title_key, title, author order by requests desc, first_requested;

-- 6) Account deletion: see supabase/delete-account.sql (run once).
