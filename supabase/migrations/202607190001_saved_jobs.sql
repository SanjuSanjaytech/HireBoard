-- Account-backed saved jobs. Every row is private to its owning Supabase user.
create table if not exists public.saved_jobs (
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id text not null,
  job_data jsonb not null check (jsonb_typeof(job_data) = 'object'),
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create index if not exists saved_jobs_user_created_idx
  on public.saved_jobs (user_id, created_at desc);

alter table public.saved_jobs enable row level security;

drop policy if exists "Users can read their saved jobs" on public.saved_jobs;
create policy "Users can read their saved jobs"
  on public.saved_jobs for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can save their own jobs" on public.saved_jobs;
create policy "Users can save their own jobs"
  on public.saved_jobs for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own saved jobs" on public.saved_jobs;
create policy "Users can update their own saved jobs"
  on public.saved_jobs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own saved jobs" on public.saved_jobs;
create policy "Users can delete their own saved jobs"
  on public.saved_jobs for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.saved_jobs to authenticated;
