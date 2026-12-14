-- ============================================================================
-- SALÃO DIGITAL — Notificação de mensagens do chat
-- Rode uma vez no Supabase: Dashboard → SQL Editor → New query → Run
-- ============================================================================

alter table public.chat_messages add column if not exists push_sent_at timestamptz;
