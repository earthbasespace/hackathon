-- 21 Aralık: veri koruma. Yalnızca ekleyici; mevcut satırlara dokunulmaz.
-- 1) Bir fazın işareti kaldırılınca yalnızca o faz silinir; sonraki fazlar artık zincirleme silinmez.
--    İşaretlenen fazdan öncekilerin doldurulması aynen sürer.
create or replace function ozel.faz_sirala()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return null; end if;   -- zincirleme eklemelerde yeniden çalışmaz
  if tg_op = 'INSERT' then
    insert into public.faz_bitis (takim_no, faz, bitis, elle, kim)
      select new.takim_no, g::smallint, new.bitis, new.elle, new.kim
      from generate_series(0, new.faz - 1) g
      where not exists (select 1 from public.faz_bitis b where b.takim_no = new.takim_no and b.faz = g)
      on conflict do nothing;
  end if;
  return null;
end $$;
revoke all on function ozel.faz_sirala() from public;

-- 2) faz_gecmis: faz_bitis'te her güncelleme ve silmede eski satır saklanır (teslim_gecmis gibi).
create table public.faz_gecmis (
  id bigint generated always as identity primary key,
  takim_no int not null references public.takimlar (no),
  faz smallint not null,
  islem text not null check (islem in ('UPDATE', 'DELETE')),
  bitis timestamptz,
  elle boolean,
  kim text,
  otomatik boolean,
  kayit timestamptz,
  kullanici uuid,
  zaman timestamptz not null default now()
);
create index faz_gecmis_takim on public.faz_gecmis (takim_no, zaman desc);

create function ozel.faz_gecmis_yaz()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.faz_gecmis (takim_no, faz, islem, bitis, elle, kim, otomatik, kayit, kullanici)
    values (old.takim_no, old.faz, tg_op, old.bitis, old.elle, old.kim, old.otomatik, old.kayit, (select auth.uid()));
  return null;
end $$;
revoke all on function ozel.faz_gecmis_yaz() from public;
create trigger faz_gecmis_yaz after update or delete on public.faz_bitis
  for each row execute function ozel.faz_gecmis_yaz();

-- Geçmiş değişmez: kimse güncelleyemez, silemez, boşaltamaz.
create function ozel.gecmis_degismez()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'gecmis-degismez' using errcode = '42501';
end $$;
revoke all on function ozel.gecmis_degismez() from public;
create trigger faz_gecmis_degismez before update or delete on public.faz_gecmis
  for each row execute function ozel.gecmis_degismez();
create trigger faz_gecmis_bosaltma before truncate on public.faz_gecmis
  for each statement execute function ozel.gecmis_degismez();

alter table public.faz_gecmis enable row level security;
revoke all on public.faz_gecmis from anon, authenticated, service_role;
grant select on public.faz_gecmis to authenticated;
grant select, insert on public.faz_gecmis to service_role;
create policy faz_gecmis_oku on public.faz_gecmis for select to authenticated
  using (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()));
