-- Soru-cevap: geri bildirimin yerini alır (eski geri_bildirim tablosu ve kuralları aynen kalır).
-- Takım hesabı soru sorar; kim, hangi takım ve zaman sunucuda yazılır. Jüri profili (jüri / organizatör hesapları)
-- bütün soruları görür, cevaplar, cevabı düzenler ya da kaldırır, soruyu siler. Cevaplayan, cevabın yanında adını yazar.
-- Cevaplanan sorular sss_cevaplar() ile herkese açıktır; soranın adı, takımı ve hesabı orada dönmez.
create table public.soru (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null references auth.users (id) on delete cascade,
  takim_no int references public.takimlar (no),
  etiket text not null,
  secilen_takim int references public.takimlar (no),
  ad text not null check (char_length(btrim(ad)) between 2 and 80 and char_length(ad) <= 80),
  soru text not null check (char_length(btrim(soru)) between 1 and 1000 and char_length(soru) <= 1000),
  zaman timestamptz not null default now(),
  duzenlendi timestamptz,
  cevap text check (cevap is null or (char_length(btrim(cevap)) between 1 and 3000 and char_length(cevap) <= 3000)),
  cevaplayan text check (cevaplayan is null or (char_length(btrim(cevaplayan)) between 2 and 80 and char_length(cevaplayan) <= 80)),
  cevap_zaman timestamptz,
  check ((cevap is null) = (cevaplayan is null))
);
create index soru_kullanici on public.soru (kullanici_id, zaman desc);
create index soru_cevap on public.soru (cevap_zaman desc) where cevap is not null;
create index soru_takim on public.soru (takim_no);
create index soru_secilen on public.soru (secilen_takim);

-- Ekleme: yalnızca takım hesabı. Damga sunucuda; cevap alanları boş başlar. Hesap başına 24 saatte en çok 30 soru.
create function ozel.soru_ekle() returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.profiller;
begin
  select * into p from public.profiller where kullanici_id = auth.uid();
  if not found or p.rol <> 'takim' then raise exception 'yalniz-takim' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('soru' || p.kullanici_id::text));
  if (select count(*) from public.soru s where s.kullanici_id = p.kullanici_id and s.zaman > now() - interval '24 hours') >= 30 then
    raise exception 'gunluk-sinir' using errcode = 'P0001';
  end if;
  new.kullanici_id := p.kullanici_id;
  new.takim_no := p.takim_no;
  new.etiket := 'Takım ' || p.takim_no;
  new.zaman := now();
  new.duzenlendi := null;
  new.cevap := null; new.cevaplayan := null; new.cevap_zaman := null;
  return new;
end $$;

-- Değişiklik: jüri yalnızca soru metnini ve cevabı değiştirir; soran yalnızca cevaplanmamış sorusunu düzenler.
create function ozel.soru_degis() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.kullanici_id := old.kullanici_id; new.takim_no := old.takim_no; new.etiket := old.etiket; new.zaman := old.zaman;
  if ozel.juri_mi() then
    if new.ad is distinct from old.ad or new.secilen_takim is distinct from old.secilen_takim then
      raise exception 'degistirilemez' using errcode = '42501';
    end if;
    if new.cevap is null then
      new.cevaplayan := null; new.cevap_zaman := null;
    elsif new.cevap is distinct from old.cevap or new.cevaplayan is distinct from old.cevaplayan then
      new.cevap_zaman := now();
    else
      new.cevap_zaman := old.cevap_zaman;
    end if;
    new.duzenlendi := old.duzenlendi;
  else
    if old.cevap is not null then raise exception 'cevaplandi' using errcode = '42501'; end if;
    if new.cevap is not null or new.cevaplayan is not null then raise exception 'yalniz-juri' using errcode = '42501'; end if;
    new.cevap_zaman := null;
    new.duzenlendi := now();
  end if;
  return new;
end $$;
revoke all on function ozel.soru_ekle(), ozel.soru_degis() from public;
create trigger soru_ekle before insert on public.soru for each row execute function ozel.soru_ekle();
create trigger soru_degis before update on public.soru for each row execute function ozel.soru_degis();
-- Ad, seçilen takımın listesinde olmalı (geri bildirimdeki denetimin aynısı).
create trigger soru_ad_denetle before insert on public.soru for each row execute function ozel.geri_ad_denetle();
create trigger soru_ad_denetle_duzenle before update of ad, secilen_takim on public.soru for each row execute function ozel.geri_ad_denetle();

revoke all on public.soru from anon, authenticated;
grant select, delete on public.soru to authenticated;
grant insert (ad, secilen_takim, soru) on public.soru to authenticated;
grant update (ad, secilen_takim, soru, cevap, cevaplayan) on public.soru to authenticated;
grant all on public.soru to service_role;
alter table public.soru enable row level security;

create policy soru_oku on public.soru for select to authenticated
  using (kullanici_id = (select auth.uid()) or (select ozel.juri_mi()));
create policy soru_ekle on public.soru for insert to authenticated
  with check (kullanici_id = (select auth.uid()));
create policy soru_duzenle on public.soru for update to authenticated
  using ((kullanici_id = (select auth.uid()) and cevap is null) or (select ozel.juri_mi()))
  with check (kullanici_id = (select auth.uid()) or (select ozel.juri_mi()));
create policy soru_sil on public.soru for delete to authenticated
  using ((kullanici_id = (select auth.uid()) and cevap is null) or (select ozel.juri_mi()));

-- Herkese açık liste: yalnızca cevaplanmış soruların metni, cevap, cevaplayanın adı ve zaman.
create function public.sss_cevaplar()
returns table (id bigint, soru text, cevap text, cevaplayan text, cevap_zaman timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.soru, s.cevap, s.cevaplayan, s.cevap_zaman from public.soru s
  where s.cevap is not null order by s.cevap_zaman desc limit 500
$$;
revoke all on function public.sss_cevaplar() from public;
grant execute on function public.sss_cevaplar() to anon, authenticated;
