-- ============================================================================
-- SALÃO DIGITAL — Conta o uso da assinatura sozinho depois do horário
-- Quando um atendimento confirmado de um cliente assinante passa do horário,
-- o uso do mês é registrado automaticamente (a cada 15 minutos).
-- ============================================================================

alter table public.appointments add column if not exists sub_counted boolean not null default false;

create or replace function public.contar_usos_assinatura()
returns integer language plpgsql security definer set search_path = public as $$
declare a record; s record; n integer := 0;
begin
  for a in
    select ap.id, ap.client_id, ap.barber_id
      from public.appointments ap
     where ap.status = 'confirmed'
       and ap.sub_counted = false
       and ap.client_id is not null
       and coalesce(ap.price, 0) > 0
       and ((ap.date::text || ' ' || coalesce(nullif(ap.time::text, ''), '00:00'))::timestamp at time zone 'America/Sao_Paulo') + interval '30 minutes' <= now()
       and ap.date::date >= current_date - 3
  loop
    select * into s from public.subscriptions
     where client_id::text = a.client_id::text and barber_id::text = a.barber_id::text and status = 'ativa'
       and (coalesce(uses_per_month, 0) = 0 or coalesce(uses_in_cycle, 0) < uses_per_month)
     order by created_at desc limit 1;
    if found then
      update public.subscriptions
         set uses_in_cycle = coalesce(uses_in_cycle, 0) + 1,
             total_uses = coalesce(total_uses, 0) + 1,
             coins_earned = coalesce(coins_earned, 0) + coalesce(coins_per_use, 0)
       where id = s.id;
      insert into public.subscription_uses (subscription_id, barber_id, coins)
      values (s.id, a.barber_id, coalesce(s.coins_per_use, 0));
      n := n + 1;
    end if;
    update public.appointments set sub_counted = true where id = a.id;
  end loop;
  return n;
end $$;
revoke all on function public.contar_usos_assinatura() from public, anon, authenticated;

select cron.unschedule(jobname) from cron.job where jobname = 'contar-usos-assinatura';
select cron.schedule('contar-usos-assinatura', '*/15 * * * *', $c$ select public.contar_usos_assinatura(); $c$);
