-- Private company watchlist and candidate resume vault.
create table if not exists public.saved_companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company_key text not null check (char_length(company_key) between 1 and 200),
  company_name text not null check (char_length(company_name) between 1 and 200),
  employer_website text not null default '' check (char_length(employer_website) <= 2048),
  employer_logo text not null default '' check (char_length(employer_logo) <= 2048),
  created_at timestamptz not null default now(),
  unique (user_id, company_key),
  unique (user_id, id)
);

create index if not exists saved_companies_user_created_idx
  on public.saved_companies (user_id, created_at desc);

alter table public.saved_companies enable row level security;

drop policy if exists "Users can read their saved companies" on public.saved_companies;
create policy "Users can read their saved companies"
  on public.saved_companies for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their saved companies" on public.saved_companies;
create policy "Users can create their saved companies"
  on public.saved_companies for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their saved companies" on public.saved_companies;
create policy "Users can update their saved companies"
  on public.saved_companies for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their saved companies" on public.saved_companies;
create policy "Users can delete their saved companies"
  on public.saved_companies for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.saved_companies to authenticated;

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  file_path text not null check (file_path like (user_id::text || '/%')),
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  unique (user_id, file_path),
  unique (user_id, id)
);

create index if not exists resumes_user_created_idx
  on public.resumes (user_id, created_at desc);

alter table public.resumes enable row level security;

drop policy if exists "Users can read their resumes" on public.resumes;
create policy "Users can read their resumes"
  on public.resumes for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their resumes" on public.resumes;
create policy "Users can create their resumes"
  on public.resumes for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their resumes" on public.resumes;
create policy "Users can update their resumes"
  on public.resumes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their resumes" on public.resumes;
create policy "Users can delete their resumes"
  on public.resumes for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.resumes to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('candidate-resumes', 'candidate-resumes', false, 10485760, array['application/pdf']::text[])
on conflict (id) do update set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can read their resume files" on storage.objects;
create policy "Users can read their resume files"
  on storage.objects for select to authenticated
  using (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can upload their resume files" on storage.objects;
create policy "Users can upload their resume files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can delete their resume files" on storage.objects;
create policy "Users can delete their resume files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'candidate-resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);

alter table public.applications
  add column if not exists resume_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'applications_owned_resume'
      and conrelid = 'public.applications'::regclass
  ) then
    alter table public.applications
      add constraint applications_owned_resume
      foreign key (user_id, resume_id) references public.resumes (user_id, id)
      on delete set null (resume_id);
  end if;
end
$$;
