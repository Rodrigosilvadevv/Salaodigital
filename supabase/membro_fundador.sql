alter table public.profiles add column if not exists membro_fundador boolean not null default false;
update public.profiles set membro_fundador = true where role = 'barber';

create or replace function public.trg_membro_fundador()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'barber' and now() < timestamptz '2027-02-01 00:00:00-03' then
    new.membro_fundador := true;
  end if;
  return new;
end $$;
drop trigger if exists membro_fundador_novos on public.profiles;
create trigger membro_fundador_novos before insert or update of role on public.profiles
for each row execute function public.trg_membro_fundador();
