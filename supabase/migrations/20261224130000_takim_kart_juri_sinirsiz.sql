-- Takım logosu herkese görünür; takım fotoğrafı ve üye bilgileri girişliye açık kalır. K12 fotoğrafı isteğe bağlı.
-- Jüri profilinde karakter sınırı yok; şirket bağlantısı eklendi. Var olan satırlar değişmez.

-- ---------- Takım kartı (Takımlar, Puanlama) ----------
create or replace function public.takim_kart_genel()
returns table (takim_no integer, ad text, aciklama text, proje_adi text, logo text, foto text)
language sql stable security definer set search_path to '' as $$
  select t.no, p.ad, p.mini_aciklama, p.proje_adi, p.logo, case when (select ozel.uye_mi()) then p.foto end
  from public.takimlar t left join public.takim_profil p on p.takim_no = t.no
  where not t.tanitim or t.no = (select ozel.takimim())
  order by t.no
$$;
revoke all on function public.takim_kart_genel() from public;
grant execute on function public.takim_kart_genel() to anon, authenticated;

-- Kova özel kalır: herkese yalnızca kayıtlı takım logosu imzalı bağlantıyla açılır.
create or replace function ozel.takim_logosu_mi(p_ad text) returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.takim_profil p join public.takimlar t on t.no = p.takim_no where p.logo = p_ad and not t.tanitim) $$;
revoke all on function ozel.takim_logosu_mi(text) from public;
grant execute on function ozel.takim_logosu_mi(text) to anon, authenticated;
create policy takim_logo_oku on storage.objects for select to anon, authenticated
  using (bucket_id = 'profil-foto' and name like 'takim-%/logo-%' and ozel.takim_logosu_mi(name));

-- ---------- K12 üye ve lise takımı fotoğrafı: isteğe bağlı (yalnızca girişliye görünür) ----------
create or replace function ozel.k12_foto_izinli() returns boolean language sql immutable set search_path to '' as $$ select true $$;

-- ---------- Jüri profili: sınırsız metin, şirket bağlantısı ----------
alter table public.juri_profil
  drop constraint juri_profil_unvan_check, drop constraint juri_profil_uzmanlik_check, drop constraint juri_profil_kurum_check,
  drop constraint juri_profil_pozisyon_check, drop constraint juri_profil_egitim_check, drop constraint juri_profil_biyografi_check,
  drop constraint juri_profil_calismalar_check, drop constraint juri_profil_linkedin_check, drop constraint juri_profil_kurum_link_check,
  drop constraint juri_profil_sosyal_link_check,
  add column sirket_link text,
  add constraint juri_profil_linkedin_check check (linkedin ~ '^https://([a-z]+\.)?linkedin\.com/[^[:space:]<>"]+$'),
  add constraint juri_profil_kurum_link_check check (kurum_link ~ '^https://[^[:space:]<>"]+$'),
  add constraint juri_profil_sirket_link_check check (sirket_link ~ '^https://[^[:space:]<>"]+$'),
  add constraint juri_profil_sosyal_link_check check (sosyal_link ~ '^https://[^[:space:]<>"]+$');
grant update (sirket_link) on public.juri_profil to authenticated;

-- Dönen sütunlar değiştiği için işlev yeniden kurulur (tablo ve veri değişmez).
drop function public.juri_profil_genel();
create function public.juri_profil_genel()
returns table (no smallint, grup text, ad text, unvan text, konum text, uzmanlik text, kurum text, pozisyon text, egitim text,
  biyografi text, calismalar text, linkedin text, kurum_link text, sirket_link text, sosyal_link text, foto text, logo text, alanlar text[])
language sql stable security definer set search_path to ''
as $$
  select p.no, p.grup, p.ad, p.unvan, p.konum, p.uzmanlik, p.kurum, p.pozisyon, p.egitim, p.biyografi, p.calismalar,
    p.linkedin, p.kurum_link, p.sirket_link, p.sosyal_link, p.foto, p.logo,
    array(select x from unnest(y.alanlar) x where x <> all (y.ai_adina) order by x)
  from public.juri_profil p join public.juri_yetki y on y.no = p.no
  order by p.no
$$;
revoke all on function public.juri_profil_genel() from public;
grant execute on function public.juri_profil_genel() to anon, authenticated;
