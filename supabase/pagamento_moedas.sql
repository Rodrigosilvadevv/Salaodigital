-- ============================================================================
-- SALÃO DIGITAL — Forma de pagamento e uso de moedas no agendamento
-- Rode uma vez no Supabase: Dashboard → SQL Editor → New query → Run
-- ============================================================================

alter table public.appointments add column if not exists payment_method text default 'local';
alter table public.appointments add column if not exists coins_used int not null default 0;
alter table public.appointments add column if not exists coin_discount numeric(10,2) not null default 0;
