-- Soru-cevap güncellemesi:
-- 1) Cevaplayanın adı isteğe bağlı: boşsa sitede "Jüri / Organizatör" yazar.
-- 2) Jüri cevabın kimlere görüneceğini seçer: herkes (Sık sorulanlardaki Katılımcı soruları) ya da yalnızca soran takım.
--    Takıma özel cevabı yalnızca soran hesap (soru_oku: kendi satırları) ve jüri okur; sss_cevaplar() onu döndürmez.
alter table public.soru drop constraint soru_check;
alter table public.soru add constraint soru_cevaplayan_cevapla check (cevap is not null or cevaplayan is null);
alter table public.soru add column herkese_acik boolean not null default true;
grant update (herkese_acik) on public.soru to authenticated;

create or replace function ozel.soru_degis() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.kullanici_id := old.kullanici_id; new.takim_no := old.takim_no; new.etiket := old.etiket; new.zaman := old.zaman;
  if ozel.juri_mi() then
    if new.ad is distinct from old.ad or new.secilen_takim is distinct from old.secilen_takim then
      raise exception 'degistirilemez' using errcode = '42501';
    end if;
    new.cevaplayan := nullif(btrim(new.cevaplayan), '');
    if new.cevap is null then
      new.cevaplayan := null; new.cevap_zaman := null; new.herkese_acik := true;
    elsif new.cevap is distinct from old.cevap or new.cevaplayan is distinct from old.cevaplayan or new.herkese_acik is distinct from old.herkese_acik then
      new.cevap_zaman := now();
    else
      new.cevap_zaman := old.cevap_zaman;
    end if;
    new.duzenlendi := old.duzenlendi;
  else
    if old.cevap is not null then raise exception 'cevaplandi' using errcode = '42501'; end if;
    if new.cevap is not null or new.cevaplayan is not null or new.herkese_acik is distinct from old.herkese_acik then
      raise exception 'yalniz-juri' using errcode = '42501';
    end if;
    new.cevap_zaman := null;
    new.duzenlendi := now();
  end if;
  return new;
end $$;
revoke all on function ozel.soru_degis() from public;

-- Herkese açık liste yalnızca "herkes görsün" seçilen cevapları döndürür.
create or replace function public.sss_cevaplar()
returns table (id bigint, soru text, cevap text, cevaplayan text, cevap_zaman timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.soru, s.cevap, s.cevaplayan, s.cevap_zaman from public.soru s
  where s.cevap is not null and s.herkese_acik order by s.cevap_zaman desc limit 500
$$;
revoke all on function public.sss_cevaplar() from public;
grant execute on function public.sss_cevaplar() to anon, authenticated;
