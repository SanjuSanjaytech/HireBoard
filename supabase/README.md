# Supabase setup

HireBoard uses Supabase Auth and Postgres for account-backed saved jobs. Create a Supabase project, configure the public project URL and anon key as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then apply the SQL migration in `migrations/`.

The anon key is intended for browser use and is safe only with row-level security enabled. Never put a Supabase service-role key in this frontend or in a `VITE_` variable.
