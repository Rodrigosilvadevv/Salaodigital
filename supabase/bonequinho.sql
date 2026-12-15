-- ============================================================================
-- SALÃO DIGITAL — Bonequinho do cliente + pedido de assinatura pelo link
-- Rode no Supabase: Dashboard → SQL Editor → New query → Run
-- ============================================================================

-- 1) Personagem do cliente (gênero, cor de pele, roupa) e controle do lembrete
alter table public.profiles add column if not exists buddy jsonb;
alter table public.profiles add column if not exists buddy_reminded_at timestamptz;

-- 2) Assinatura pedida pelo cliente no link do profissional (status 'pendente')
alter table public.subscriptions drop constraint if exists subscriptions_status_check;

-- ============================================================================
-- 3) OPCIONAL — lembrete automático do bonequinho todo dia às 18h (Brasília)
--    Antes de rodar esta parte:
--    a) Em Edge Functions → Secrets, crie CRON_SECRET com uma senha qualquer
--    b) Troque COLE_A_MESMA_SENHA e COLE_SUA_ANON_KEY abaixo
--       (a anon key fica em Settings → API → anon public)
-- ============================================================================
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select cron.schedule('lembrete-bonequinho', '0 21 * * *', $$
--   select net.http_post(
--     url := 'https://llswpmdogevsnsrhnsrw.supabase.co/functions/v1/send-push',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer COLE_SUA_ANON_KEY',
--       'x-cron-secret', 'COLE_A_MESMA_SENHA'
--     ),
--     body := '{"mode":"buddy_reminders"}'::jsonb
--   );
-- $$);
