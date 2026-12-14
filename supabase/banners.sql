-- ============================================================================
-- SALÃO DIGITAL — Banners editáveis pelo admin
-- Rode uma vez no Supabase: Dashboard → SQL Editor → New query → Run
-- ============================================================================

create table if not exists public.app_banners (
  id          bigint generated always as identity primary key,
  placement   text not null default 'home_gallery',
  image_url   text not null,
  link_url    text,
  sort_order  int  not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists app_banners_placement_idx on public.app_banners (placement, active, sort_order);

alter table public.app_banners enable row level security;
drop policy if exists app_banners_all on public.app_banners;
drop policy if exists app_banners_read on public.app_banners;
create policy app_banners_read on public.app_banners for select using (true);

-- Sem políticas de insert/update/delete: com a chave pública ninguém altera os banners.
-- Só a função admin-banners (que confere o login do admin) consegue mudar a tabela.
