-- ============================================================================
-- SALÃO DIGITAL — Lembretes automáticos (bonequinho, profissionais e clientes)
--
-- ANTES DE RODAR:
--   1) Supabase → Edge Functions → Secrets → crie CRON_SECRET com uma senha qualquer
--   2) Troque abaixo COLE_A_MESMA_SENHA pela senha do passo 1
--   3) Troque COLE_SUA_ANON_KEY pela chave "anon public" (Settings → API)
--   4) Rode tudo no SQL Editor
-- ============================================================================

alter table public.profiles add column if not exists engage_reminded_at timestamptz;
alter table public.profiles add column if not exists buddy_reminded_at timestamptz;
alter table public.profiles add column if not exists buddy jsonb;

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobname) from cron.job
 where jobname in ('lembrete-bonequinho', 'engajamento-profissionais', 'engajamento-clientes');

-- Bonequinho sujo (13 dias sem agendar): todo dia às 18h de Brasília
select cron.schedule('lembrete-bonequinho', '0 21 * * *', $$
  select net.http_post(
    url := 'https://llswpmdogevsnsrhnsrw.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer COLE_SUA_ANON_KEY','x-cron-secret','COLE_A_MESMA_SENHA'),
    body := '{"mode":"buddy_reminders"}'::jsonb
  );
$$);

-- Profissionais: toda segunda às 10h de Brasília (no máximo 1 por semana)
select cron.schedule('engajamento-profissionais', '0 13 * * 1', $$
  select net.http_post(
    url := 'https://llswpmdogevsnsrhnsrw.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer COLE_SUA_ANON_KEY','x-cron-secret','COLE_A_MESMA_SENHA'),
    body := '{"mode":"auto_engagement","audience":"barbers"}'::jsonb
  );
$$);

-- Clientes: toda quinta às 19h de Brasília (cada cliente recebe no máximo a cada 13 dias)
select cron.schedule('engajamento-clientes', '0 22 * * 4', $$
  select net.http_post(
    url := 'https://llswpmdogevsnsrhnsrw.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer COLE_SUA_ANON_KEY','x-cron-secret','COLE_A_MESMA_SENHA'),
    body := '{"mode":"auto_engagement","audience":"clients"}'::jsonb
  );
$$);

-- Para conferir os agendamentos: select jobname, schedule from cron.job;
-- Para parar um deles:            select cron.unschedule('engajamento-clientes');
