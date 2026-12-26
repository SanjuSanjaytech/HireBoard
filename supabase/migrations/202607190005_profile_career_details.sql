-- Additional private career context, stored on each user's existing profile row.
-- The existing profiles RLS policies continue to scope reads and writes by user_id.
alter table public.profiles
  add column if not exists summary text not null default ''
    check (char_length(summary) <= 1200),
  add column if not exists target_roles text[] not null default '{}'
    check (cardinality(target_roles) <= 6),
  add column if not exists experience_years smallint
    check (experience_years is null or experience_years between 0 and 60),
  add column if not exists linkedin_url text not null default ''
    check (char_length(linkedin_url) <= 2048),
  add column if not exists portfolio_url text not null default ''
    check (char_length(portfolio_url) <= 2048);
