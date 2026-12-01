-- Applied and privilege-checked on staging uapviogjpcxhotqfayvj only. Never apply to production without review.
create or replace function public.jamals_abort(p_token text, p_reason text default 'window_close') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.jamals_attempts%rowtype;
begin
  if p_reason not in ('window_close','alt_f4','test_mode') then raise exception 'invalid abort reason'; end if;
  select * into a from public.jamals_attempts where token_hash=extensions.digest(coalesce(p_token,''),'sha256') for update;
  if not found then raise exception 'invalid session'; end if;
  if a.status='in_progress' then
    update public.jamals_attempts set status='abandoned',result='FAIL',submitted_at=now(),last_seen=now() where id=a.id;
    insert into public.jamals_audit(actor,action,attempt_id,reason) values(null,'ABORTED',a.id,p_reason);
  end if;
  return jsonb_build_object('status',(select status from public.jamals_attempts where id=a.id),
                            'result',(select result from public.jamals_attempts where id=a.id));
end $$;
revoke all on function public.jamals_abort(text,text) from public,authenticated;
grant execute on function public.jamals_abort(text,text) to anon;
