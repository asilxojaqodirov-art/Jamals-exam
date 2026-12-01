-- Applied on staging uapviogjpcxhotqfayvj only; never apply to production without approval.
create or replace function public.jamals_media_identity(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.jamals_attempts%rowtype;
begin
  select * into a from public.jamals_attempts where token_hash=extensions.digest(coalesce(p_token,''),'sha256')
    and status='in_progress' and last_seen>now()-interval '15 seconds';
  if not found then raise exception 'media session unavailable'; end if;
  return jsonb_build_object('attempt_id',a.id,'status',a.status);
end $$;
revoke all on function public.jamals_media_identity(text) from public,authenticated;
grant execute on function public.jamals_media_identity(text) to anon;
