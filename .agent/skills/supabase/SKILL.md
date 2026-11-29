# Supabase Skill
- Project: jamals-exam, URL from VITE_SUPABASE_URL, key from VITE_SUPABASE_ANON_KEY.
- Tables: attempts, codes. Storage bucket: cctv, PUBLIC.
- attempts columns: latest_snapshot_url, mic_level, last_seen, status.
- Heartbeat: update attempts set last_seen=now(), status='online' every 5s.
- Offline rule: if now - last_seen > 15s, close stream, show OFFLINE. Never show last photo.
- Use official docs: https://supabase.com/docs
- Never enable RLS without testing anon access. Test with anon key in private tab.
