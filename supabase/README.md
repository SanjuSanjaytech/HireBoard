# Supabase setup and migration status

HireBoard uses Supabase Auth and Postgres for account-backed data. The browser uses `VITE_SUPABASE_URL` and the public anon key in `VITE_SUPABASE_ANON_KEY`; row-level security is required for every user-owned table. Never put a service-role key in this frontend.

The migration files are local SQL. Current project status supplied by the owner: migration `202607190001_saved_jobs.sql` has been applied to the hosted project; `202607190002_saved_searches_and_applications.sql`, `202607190003_profiles.sql`, and `202607190004_private_profile_photos.sql` have not been applied. Saved searches, the tracker, profile persistence, and private photo storage therefore remain unverified against hosted Supabase.

Review the pending SQL before applying it to any project. Apply migrations in filename order with the Supabase SQL editor or CLI. No cloud migration or project setting was changed as part of this local implementation.
