-- Persist manual saved-search checkpoints and application planning details.
-- Email delivery is intentionally not configured by this migration.
alter table public.saved_searches
  add column if not exists seen_job_ids text[] not null default '{}',
  add column if not exists last_checked_at timestamptz;

alter table public.applications
  add column if not exists follow_up_at date,
  add column if not exists interview_at date,
  add column if not exists contact_name text not null default ''
    check (char_length(contact_name) <= 120),
  add column if not exists contact_email text not null default ''
    check (char_length(contact_email) <= 254);

create index if not exists applications_user_follow_up_idx
  on public.applications (user_id, follow_up_at)
  where follow_up_at is not null;

-- Composite ownership key lets dependent private records prove that both rows
-- belong to the same user, rather than relying on an ID alone.
create unique index if not exists applications_user_id_id_unique
  on public.applications (user_id, id);

create table if not exists public.application_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  application_id uuid not null,
  from_status text check (from_status is null or from_status in ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')),
  to_status text not null check (to_status in ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')),
  occurred_at timestamptz not null default now(),
  foreign key (user_id, application_id) references public.applications (user_id, id) on delete cascade
);

create index if not exists application_events_user_application_time_idx
  on public.application_events (user_id, application_id, occurred_at);

alter table public.application_events enable row level security;

drop policy if exists "Users can read their application events" on public.application_events;
create policy "Users can read their application events"
  on public.application_events for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.application_events to authenticated;

create or replace function public.record_application_status_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.application_events (user_id, application_id, from_status, to_status, occurred_at)
    values (new.user_id, new.id, null, new.status, new.created_at);
  elsif old.status is distinct from new.status then
    insert into public.application_events (user_id, application_id, from_status, to_status, occurred_at)
    values (new.user_id, new.id, old.status, new.status, now());
  end if;
  return new;
end;
$$;

drop trigger if exists applications_record_status_event on public.applications;
create trigger applications_record_status_event
  after insert or update on public.applications
  for each row execute function public.record_application_status_event();

insert into public.application_events (user_id, application_id, from_status, to_status, occurred_at)
select application.user_id, application.id, null, application.status, application.created_at
from public.applications as application
where not exists (
  select 1 from public.application_events as event
  where event.user_id = application.user_id
    and event.application_id = application.id
);
