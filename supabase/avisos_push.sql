-- ============================================================================
-- SALÃO DIGITAL — Avisos push do profissional (sem aprovação, com limite semanal)
-- Rode TUDO isto uma vez no Supabase: Dashboard → SQL Editor → New query → Run
-- ============================================================================

-- 1) CONFIGURAÇÕES (limite semanal e exigência de plano pago) --------------
create table if not exists public.app_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
drop policy if exists app_settings_read on public.app_settings;
create policy app_settings_read on public.app_settings for select using (true);

insert into public.app_settings (key, value) values
  ('aviso_limite_semanal', '5'),
  ('aviso_somente_plano_pago', 'false')
on conflict (key) do nothing;

-- Para mudar o limite depois:
--   update public.app_settings set value = '10' where key = 'aviso_limite_semanal';
-- Para liberar só para quem tem plano pago:
--   update public.app_settings set value = 'true' where key = 'aviso_somente_plano_pago';

-- 2) HISTÓRICO: usa a tabela push_requests que já existe -------------------
alter table public.push_requests add column if not exists recipients int default 0;
create index if not exists push_requests_barber_week_idx on public.push_requests (barber_id, status, created_at desc);

-- 3) CLIENTE DESLIGA AVISOS DE UM PROFISSIONAL -----------------------------
create table if not exists public.broadcast_mutes (
  client_id  text not null,
  barber_id  text not null,
  created_at timestamptz not null default now(),
  primary key (client_id, barber_id)
);
alter table public.broadcast_mutes enable row level security;
drop policy if exists mutes_all on public.broadcast_mutes;
create policy mutes_all on public.broadcast_mutes for all using (true) with check (true);

-- 4) BLOQUEIO PELO ADMIN ----------------------------------------------------
alter table public.profiles add column if not exists broadcast_blocked boolean not null default false;
