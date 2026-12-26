create or replace function public.admin_delete_appointments(p_user text, p_pass text, p_ids bigint[])
returns integer language plpgsql security definer set search_path = public as $$
declare ok boolean; n integer;
begin
  select public.admin_login(p_user, p_pass) into ok;
  if not coalesce(ok, false) then raise exception 'Acesso negado'; end if;
  delete from public.reviews where appointment_id = any(p_ids);
  delete from public.appointments where id = any(p_ids);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.admin_delete_appointments(text, text, bigint[]) from public;
grant execute on function public.admin_delete_appointments(text, text, bigint[]) to anon, authenticated;
