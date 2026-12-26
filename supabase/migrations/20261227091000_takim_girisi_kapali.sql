-- Takım ve misafir girişi ikinci bir karara kadar kapalı. Hiçbir kayıt ve şifre değişmez; yalnızca erişim durur.
-- YENİDEN AÇMAK: ozel.takim_girisi_acik() içindeki false → true; en alttaki yetkiler için dosya sonundaki nota bak.
create or replace function ozel.takim_girisi_acik() returns boolean language sql immutable set search_path to '' as $$ select false $$;
revoke all on function ozel.takim_girisi_acik() from public;
grant execute on function ozel.takim_girisi_acik() to anon, authenticated;

create or replace function ozel.takimim() returns integer language sql stable security definer set search_path to '' as $$
  select takim_no from public.profiller where kullanici_id = (select auth.uid()) and rol = 'takim' and ozel.takim_girisi_acik() $$;
create or replace function ozel.uye_mi() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiller where kullanici_id = (select auth.uid()) and ((rol = 'juri' and not misafir) or ozel.takim_girisi_acik())) $$;
create or replace function ozel.juri_mi() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiller where kullanici_id = (select auth.uid()) and rol = 'juri' and (not misafir or ozel.takim_girisi_acik())) $$;

-- Girişsiz ziyaretçiye takım, sıralama ve soru verisi dönmez (jüri kartları açık kalır).
revoke execute on function public.takim_kart_genel(), public.takim_profil_genel(), public.takim_proje_genel(), public.siralama(),
  public.sss_sorular(), public.sss_cevaplar(), public.juri_sorulari(), public.takim_kilit() from anon;
alter policy takim_sayfalari_girissiz_oku on storage.objects
  using (bucket_id = 'takim-sayfalari' and name ~ '^sayfa-(0[1-9]|1[0-2])\.jpg$' and ozel.takim_girisi_acik());
alter policy takim_ekran_dosya_oku on storage.objects to authenticated;
alter policy takim_logo_oku on storage.objects to authenticated;
alter policy soru_gorsel_oku on storage.objects to authenticated;
-- Bilgilendirme rehberi yalnızca tam yetkili hesaplara.
alter policy rehber_oku on storage.objects
  using (bucket_id = 'rehber' and (select ozel.icerik_tam()) and coalesce((select storage.operation()), '') not like '%list%');
-- Geri açarken: yukarıdaki sekiz işlev için "grant execute … to anon", üç dosya kuralı için "to anon, authenticated",
-- rehber_oku için ozel.icerik_tam() yerine ozel.uye_mi().
