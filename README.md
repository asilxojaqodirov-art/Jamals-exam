# JAMALS - Imtihon - REAL HOSTED
Owner: asilxojaqodirov-art - free, no IT team, exam only. No phone, no marketing.

## Deploy
1. GitHub: New repo `jamals-exam` -> Upload this ZIP (Upload files) -> Commit
2. Supabase: New Project -> SQL Editor -> Run supabase/schema.sql
3. Vercel: Import `jamals-exam` -> Add env VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY -> Deploy
4. You get https://jamals-exam.vercel.app - real hosted server.

## Login
- Staff: rahbar / jamals123 (change in Supabase Auth, then create real teachers)
- Student test codes: TEST-S1, TEST-S2, TEST-S3 for group TEST-1

## Data
Supabase Postgres: profiles, exams, exam_codes, attempts, warnings, accommodations
If Supabase not configured, app falls back to localStorage so you can still test.
