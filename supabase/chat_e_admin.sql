-- ============================================================================
-- SALÃO DIGITAL — Chat profissional↔cliente + funções do painel admin
-- Rode TUDO isto uma vez no Supabase: Dashboard → SQL Editor → New query → Run
-- ============================================================================

-- 1) TABELA DO CHAT ----------------------------------------------------------
create table if not exists public.chat_messages (
  id          bigint generated always as identity primary key,
  barber_id   text not null,
  client_id   text not null,
  sender_role text not null check (sender_role in ('barber','client')),
  message     text not null check (length(message) between 1 and 2000),
  barber_name text,
  client_name text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists chat_messages_pair_idx   on public.chat_messages (barber_id, client_id, created_at);
create index if not exists chat_messages_client_idx on public.chat_messages (client_id, created_at);

alter table public.chat_messages enable row level security;
drop policy if exists chat_select on public.chat_messages;
drop policy if exists chat_insert on public.chat_messages;
drop policy if exists chat_update on public.chat_messages;
create policy chat_select on public.chat_messages for select using (true);
create policy chat_insert on public.chat_messages for insert with check (true);
create policy chat_update on public.chat_messages for update using (true) with check (true);

-- Realtime (mensagens chegam na hora)
-- Usando $body$ para não conflitar com $$ das funções abaixo
do $body$
begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object then null;
end $body$;

-- 2) FUNÇÕES DO PAINEL ADMIN --------------------------------------------------
create or replace function public.admin_get_all(p_user text, p_pass text)
returns json language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_login(p_user, p_pass) then
    raise exception 'acesso negado';
  end if;
  return json_build_object(
    'profiles',         coalesce((select json_agg(p) from public.profiles p), '[]'::json),
    'appointments',     coalesce((select json_agg(a) from (select * from public.appointments order by created_at desc limit 2000) a), '[]'::json),
    'support_messages', coalesce((select json_agg(s) from (select * from public.support_messages order by created_at desc limit 500) s), '[]'::json),
    'chat_messages',    coalesce((select json_agg(c) from (select * from public.chat_messages order by created_at desc limit 2000) c), '[]'::json)
  );
end $$;

create or replace function public.admin_update_profile(p_user text, p_pass text, p_id text, p_patch jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_login(p_user, p_pass) then raise exception 'acesso negado'; end if;
  if p_patch ? 'admin_tags' then
    update public.profiles set admin_tags = (select coalesce(array_agg(x), '{}') from jsonb_array_elements_text(p_patch->'admin_tags') x) where id::text = p_id;
  end if;
  if p_patch ? 'featured_rank' then
    update public.profiles set featured_rank = nullif(p_patch->>'featured_rank','')::int where id::text = p_id;
  end if;
  if p_patch ? 'is_visible' then
    update public.profiles set is_visible = (p_patch->>'is_visible')::boolean where id::text = p_id;
  end if;
end $$;

create or replace function public.admin_delete_profile(p_user text, p_pass text, p_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_login(p_user, p_pass) then raise exception 'acesso negado'; end if;
  delete from public.chat_messages where barber_id = p_id or client_id = p_id;
  delete from public.appointments  where barber_id::text = p_id or client_id::text = p_id;
  delete from public.profiles      where id::text = p_id;
end $$;

grant execute on function public.admin_get_all(text,text)                     to anon, authenticated;
grant execute on function public.admin_update_profile(text,text,text,jsonb)   to anon, authenticated;
grant execute on function public.admin_delete_profile(text,text,text)         to anon, authenticated;

-- 3) CLIENTE FIEL (confirmação automática) + campos do onboarding ----------
alter table public.profiles add column if not exists auto_confirm_loyal boolean not null default true;
alter table public.profiles add column if not exists loyal_min_visits  int     not null default 3;
alter table public.profiles add column if not exists bio               text;
alter table public.profiles add column if not exists work_photos       jsonb   default '[]'::jsonb;
alter table public.profiles add column if not exists onboarding_done   boolean default false;
alter table public.profiles add column if not exists slug              text;

-- 4) ASSINATURAS MENSAIS DE CLIENTES ---------------------------------------
create table if not exists public.client_subscriptions (
  id                 bigint generated always as identity primary key,
  barber_id          text not null,
  client_id          text,
  client_name        text not null,
  client_phone       text,
  plan_name          text default 'Plano mensal',
  services_per_month int  not null default 4,
  price              numeric default 0,
  active             boolean not null default true,
  created_at         timestamptz not null default now()
);
create index if not exists client_subs_barber_idx on public.client_subscriptions (barber_id);
alter table public.client_subscriptions enable row level security;
drop policy if exists subs_all on public.client_subscriptions;
create policy subs_all on public.client_subscriptions for all using (true) with check (true);
alter table public.appointments add column if not exists subscription_id bigint;
create index if not exists appointments_sub_idx on public.appointments (subscription_id);
