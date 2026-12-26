alter table public.appointments add column if not exists reminder_sent_at timestamptz;
alter table public.appointments add column if not exists client_response text;

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null,
  client_id uuid not null,
  client_name text,
  date text not null,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  unique (barber_id, client_id, date)
);
alter table public.waitlist enable row level security;
drop policy if exists waitlist_all on public.waitlist;
create policy waitlist_all on public.waitlist for all to public using (true) with check (true);

create or replace function public.cliente_nao_vou(p_ids bigint[], p_client uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare a record; n integer := 0; slots jsonb; day jsonb;
begin
  for a in select * from public.appointments where id = any(p_ids) and client_id = p_client and status in ('pending','confirmed') loop
    if a.status = 'confirmed' and a.time is not null then
      select coalesce(available_slots, '{}'::jsonb) into slots from public.profiles where id = a.barber_id;
      day := coalesce(slots -> a.date, '[]'::jsonb);
      if not day @> to_jsonb(a.time) then
        select coalesce(jsonb_agg(v order by v), '[]'::jsonb) into day from jsonb_array_elements_text(day || to_jsonb(a.time)) v;
        update public.profiles set available_slots = jsonb_set(slots, array[a.date], day, true) where id = a.barber_id;
      end if;
    end if;
    update public.appointments set status = 'rejected', client_response = 'cancelado' where id = a.id;
    n := n + 1;
  end loop;
  return n;
end $$;
grant execute on function public.cliente_nao_vou(bigint[], uuid) to anon, authenticated;

create or replace function public.trg_horario_liberado()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'rejected' and old.status = 'confirmed'
     and coalesce(new.service_name, '') not like '% (continuação)' then
    perform public.call_send_push(jsonb_build_object('mode', 'slot_freed', 'appointment_id', new.id));
  end if;
  return new;
end $$;
drop trigger if exists horario_liberado on public.appointments;
create trigger horario_liberado after update of status on public.appointments
for each row execute function public.trg_horario_liberado();

select cron.unschedule(jobname) from cron.job where jobname = 'lembrete-1h';
select cron.schedule('lembrete-1h', '*/10 * * * *', $c$ select public.call_send_push('{"mode":"appt_reminders"}'::jsonb); $c$);
