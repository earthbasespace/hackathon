-- Takım üyelerinin adları: geri bildirim formunda ad listeden seçilir. Adlar repoya girmez;
-- tabloyu scripts/uye-yukle.py doldurur (service_role). Yalnızca profili olan girişli kullanıcı okur.
create table public.uyeler (
  takim_no int not null references public.takimlar (no),
  ad text not null check (char_length(btrim(ad)) between 2 and 80),
  primary key (takim_no, ad)
);
revoke all on public.uyeler from anon, authenticated;
grant select on public.uyeler to authenticated;
grant all on public.uyeler to service_role;
alter table public.uyeler enable row level security;
create policy uye_oku on public.uyeler for select to authenticated using ((select ozel.uye_mi()));

-- Takım seçilmişse ad o takımın listesinde olmalı (takımın listesi boşsa denetlenmez).
create function ozel.geri_ad_denetle() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.secilen_takim is not null
     and exists (select 1 from public.uyeler where takim_no = new.secilen_takim)
     and not exists (select 1 from public.uyeler where takim_no = new.secilen_takim and ad = new.ad) then
    raise exception 'ad-listede-yok' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function ozel.geri_ad_denetle() from public;
create trigger geri_ad_denetle before insert on public.geri_bildirim for each row execute function ozel.geri_ad_denetle();
