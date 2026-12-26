# Database migrations

Review and apply migrations in filename order:

1. `202607190001_saved_jobs.sql` creates the private saved-jobs table and RLS policies.
2. `202607190002_saved_searches_and_applications.sql` creates owner-scoped saved searches and application records with private notes.
3. `202607190003_profiles.sql` creates owner-scoped profile fields and supported job preferences.
4. `202607190004_private_profile_photos.sql` adds a private Storage bucket, avatar path, and per-user object policies.
5. `202607190005_profile_career_details.sql` adds private career summary, target roles, years of experience, and profile links to the existing owner-scoped profile row.
6. `202607190006_search_alerts_and_application_planning.sql` adds manual saved-search checkpoints, private application follow-up/interview dates and contacts, plus a database-generated status timeline.
7. `202607190007_company_watchlist_and_resume_vault.sql` adds owner-scoped company watchlists, a private PDF resume bucket and metadata, and an optional application-to-resume reference.

Per the project's recorded setup status, migration 001 is applied to the hosted project. Migrations 002 through 007 are local and have not been applied. The new search-check, application-planning, company-watchlist, and resume-vault features require migrations 006 and 007 (and their earlier dependencies). These files are reviewable local SQL only; do not infer that they are live. The local tests use mocked Supabase clients and do not verify a hosted project or Storage policies.
