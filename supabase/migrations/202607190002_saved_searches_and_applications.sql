-- User-owned saved searches and application tracker rows.
create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  search_data jsonb not null check (jsonb_typeof(search_data) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists saved_searches_user_created_idx
  on public.saved_searches (user_id, created_at desc);

alter table public.saved_searches enable row level security;

drop policy if exists "Users can read their saved searches" on public.saved_searches;
create policy "Users can read their saved searches"
  on public.saved_searches for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their saved searches" on public.saved_searches;
create policy "Users can create their saved searches"
  on public.saved_searches for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their saved searches" on public.saved_searches;
create policy "Users can update their saved searches"
  on public.saved_searches for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their saved searches" on public.saved_searches;
create policy "Users can delete their saved searches"
  on public.saved_searches for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.saved_searches to authenticated;

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id text not null,
  job_data jsonb not null check (jsonb_typeof(job_data) = 'object'),
  status text not null default 'saved'
    check (status in ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')),
  notes text not null default '' check (char_length(notes) <= 4000),
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);

create index if not exists applications_user_updated_idx
  on public.applications (user_id, updated_at desc);

alter table public.applications enable row level security;

drop policy if exists "Users can read their applications" on public.applications;
create policy "Users can read their applications"
  on public.applications for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their applications" on public.applications;
create policy "Users can create their applications"
  on public.applications for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their applications" on public.applications;
create policy "Users can update their applications"
  on public.applications for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their applications" on public.applications;
create policy "Users can delete their applications"
  on public.applications for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.applications to authenticated;
