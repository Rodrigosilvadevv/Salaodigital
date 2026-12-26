alter table public.appointments add column if not exists no_show boolean not null default false;
alter table public.appointments add column if not exists birthday_pct integer not null default 0;
alter table public.profiles add column if not exists birthday text;
alter table public.profiles add column if not exists birthday_discount integer not null default 10;
alter table public.profiles add column if not exists birthday_notified_year integer;
alter table public.profiles add column if not exists geo_req_id bigint;

select cron.schedule('resumo-semanal', '0 23 * * 0', $c$ select public.call_send_push('{"mode":"weekly_summary"}'::jsonb); $c$);
select cron.schedule('aniversario-clientes', '0 15 * * *', $c$ select public.call_send_push('{"mode":"birthday_reminders"}'::jsonb); $c$);
select cron.schedule('aplicar-geocode', '*/5 * * * *', $c$ select public.aplicar_geocode(); $c$);
