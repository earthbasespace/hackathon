-- Kişisel jüri hesapları: puanlama alanı (A–E), 1–5 kriter puanı, jüri profili ve jüri onayı. Yalnızca ekler; var olan tablo ve satırlara dokunmaz.
-- Eski ortak jüri hesabının juri_puan tablosu ve akışı aynen durur.
-- Hesaplar ve hangi hesabın hangi alanı puanlayacağı burada değil, tools/juri-hesap-olustur.py ile (service key) yazılır.

-- ---------- Yetki: kim, hangi alan ----------
create table if not exists public.juri_yetki (
  kullanici_id uuid primary key references auth.users(id),
  no smallint not null unique check (no between 1 and 99),              -- jüri listesindeki sıra; fotoğraf klasörü juri-<no>
  alanlar text[] not null check (alanlar <@ array['A', 'B', 'C', 'D', 'E'] and cardinality(alanlar) > 0),
  ai_adina text[] not null default '{}' check (ai_adina <@ alanlar)      -- "EarthBase AI adına" girilen alanlar
);
alter table public.juri_yetki enable row level security;
revoke all on public.juri_yetki from anon, authenticated;
grant select on public.juri_yetki to authenticated;
grant all on public.juri_yetki to service_role;
create policy juri_yetki_oku on public.juri_yetki for select to authenticated using (kullanici_id = (select auth.uid()));

create or replace function ozel.juri_alanim(p_alan text) returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.juri_yetki y join public.profiller p using (kullanici_id)
  where y.kullanici_id = (select auth.uid()) and p.rol = 'juri' and not p.misafir and p_alan = any (y.alanlar)) $$;
create or replace function ozel.juri_nom() returns smallint language sql stable security definer set search_path to ''
as $$ select no from public.juri_yetki where kullanici_id = (select auth.uid()) $$;
revoke all on function ozel.juri_alanim(text), ozel.juri_nom() from public;
grant execute on function ozel.juri_alanim(text), ozel.juri_nom() to authenticated;

-- ---------- Puan: her jüri yalnızca kendi satırlarını görür ve yazar ----------
create table if not exists public.juri_kriter_puan (
  juri_id uuid not null default auth.uid() references auth.users(id),
  takim_no integer not null references public.takimlar(no) check (takim_no between 1 and 11),
  kategori text not null,
  kriter smallint not null,
  puan smallint check (puan between 1 and 5),                             -- boş: puan geri alındı (satır silinmez)
  guncelleme timestamptz not null default now(),
  primary key (juri_id, takim_no, kategori, kriter),
  constraint juri_kriter_araligi check (kriter >= 1 and kriter <= case kategori when 'A' then 8 when 'B' then 6 when 'C' then 3 when 'D' then 4 when 'E' then 10 else 0 end)
);
create index if not exists juri_kriter_puan_takim on public.juri_kriter_puan (takim_no, kategori);
alter table public.juri_kriter_puan enable row level security;
revoke all on public.juri_kriter_puan from anon, authenticated;
grant select, insert, update on public.juri_kriter_puan to authenticated;  -- silme yok
grant all on public.juri_kriter_puan to service_role;
create policy kriter_puan_oku on public.juri_kriter_puan for select to authenticated using (juri_id = (select auth.uid()));
create policy kriter_puan_ekle on public.juri_kriter_puan for insert to authenticated
  with check (juri_id = (select auth.uid()) and ozel.juri_alanim(kategori));
create policy kriter_puan_duzenle on public.juri_kriter_puan for update to authenticated
  using (juri_id = (select auth.uid()) and ozel.juri_alanim(kategori))
  with check (juri_id = (select auth.uid()) and ozel.juri_alanim(kategori));

create or replace function ozel.kriter_puan_damgala() returns trigger language plpgsql set search_path to ''
as $$ begin new.guncelleme := now(); return new; end $$;
create trigger kriter_puan_zaman before insert or update on public.juri_kriter_puan for each row execute function ozel.kriter_puan_damgala();

-- Kişisel jüri hesapları eski ortak tabloyu (başka jürilerin adıyla duran puanlar) göremez ve değiştiremez.
create policy kisisel_juri_giremez on public.juri_puan as restrictive for all to authenticated
  using ((select ozel.juri_nom()) is null) with check ((select ozel.juri_nom()) is null);

-- Toplamlar: yalnızca jüri girişi (misafir değil). Kriter ortalamalarının toplamı; jüri kimliği, kişi sayısı ve kriter ayrıntısı dönmez.
create or replace function public.juri_toplam()
returns table (takim_no integer, a numeric, b numeric, c numeric, d numeric, e numeric)
language sql stable security definer set search_path to ''
as $$
  with ort as (
    select k.takim_no, k.kategori, avg(k.puan) as o from public.juri_kriter_puan k where k.puan is not null
    group by k.takim_no, k.kategori, k.kriter)
  select t.no,
    round(sum(o.o) filter (where o.kategori = 'A'), 2), round(sum(o.o) filter (where o.kategori = 'B'), 2),
    round(sum(o.o) filter (where o.kategori = 'C'), 2), round(sum(o.o) filter (where o.kategori = 'D'), 2),
    round(sum(o.o) filter (where o.kategori = 'E'), 2)
  from public.takimlar t left join ort o on o.takim_no = t.no
  where not t.tanitim and (select ozel.juri_mi()) and not (select ozel.misafir_mi())
  group by t.no order by t.no
$$;
revoke all on function public.juri_toplam() from public, anon;
grant execute on function public.juri_toplam() to authenticated;

-- ---------- Jüri onayı (KVKK + yarışma kuralları; kayıt ücreti yok) ----------
create table if not exists public.juri_onay (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null default auth.uid() references auth.users(id),
  kvkk boolean not null check (kvkk),
  kurallar boolean not null check (kurallar),
  zaman timestamptz not null default now()
);
create index if not exists juri_onay_kullanici on public.juri_onay (kullanici_id);
alter table public.juri_onay enable row level security;
revoke all on public.juri_onay from anon, authenticated;
grant insert (kvkk, kurallar) on public.juri_onay to authenticated;
grant all on public.juri_onay to service_role;
create policy juri_onay_ekle on public.juri_onay for insert to authenticated
  with check (kullanici_id = (select auth.uid()) and (select ozel.juri_mi()) and not (select ozel.misafir_mi()));

-- ---------- Jüri profili ----------
create table if not exists public.juri_profil (
  no smallint primary key references public.juri_yetki(no),
  grup text not null default 'uye' check (char_length(grup) <= 20),
  ad text not null check (char_length(ad) between 2 and 80),
  unvan text check (char_length(unvan) <= 80),
  konum text check (char_length(konum) <= 80),
  uzmanlik text check (char_length(uzmanlik) <= 120),
  kurum text check (char_length(kurum) <= 120),
  pozisyon text check (char_length(pozisyon) <= 120),
  egitim text check (char_length(egitim) <= 400),
  biyografi text check (char_length(biyografi) <= 1200),
  calismalar text check (char_length(calismalar) <= 800),
  linkedin text check (linkedin ~ '^https://([a-z]+\.)?linkedin\.com/[^[:space:]<>"]+$' and char_length(linkedin) <= 300),
  kurum_link text check (kurum_link ~ '^https://[^[:space:]<>"]+$' and char_length(kurum_link) <= 300),
  sosyal_link text check (sosyal_link ~ '^https://[^[:space:]<>"]+$' and char_length(sosyal_link) <= 300),
  foto text check (foto ~ '^juri-[0-9]{1,2}/foto-[0-9a-f]{16}\.(jpg|webp)$'),
  logo text check (logo ~ '^juri-[0-9]{1,2}/logo-[0-9a-f]{16}\.(jpg|webp)$'),
  guncelleme timestamptz not null default now(),
  constraint juri_profil_klasor check ((foto is null or foto like 'juri-' || no || '/%') and (logo is null or logo like 'juri-' || no || '/%'))
);
alter table public.juri_profil enable row level security;
revoke all on public.juri_profil from anon, authenticated;
grant select on public.juri_profil to authenticated;
grant update (unvan, uzmanlik, kurum, pozisyon, egitim, biyografi, calismalar, linkedin, kurum_link, sosyal_link, foto, logo) on public.juri_profil to authenticated;
grant all on public.juri_profil to service_role;
create policy juri_profil_oku on public.juri_profil for select to authenticated using (no = (select ozel.juri_nom()));
create policy juri_profil_duzenle on public.juri_profil for update to authenticated
  using (no = (select ozel.juri_nom()) and not (select ozel.misafir_mi())) with check (no = (select ozel.juri_nom()));
create trigger juri_profil_zaman before update on public.juri_profil for each row execute function ozel.kriter_puan_damgala();

-- Herkese açık jüri listesi: profil ve puanlama alanı; hesap kimliği dönmez.
create or replace function public.juri_profil_genel()
returns table (no smallint, grup text, ad text, unvan text, konum text, uzmanlik text, kurum text, pozisyon text, egitim text,
  biyografi text, calismalar text, linkedin text, kurum_link text, sosyal_link text, foto text, logo text, alanlar text[])
language sql stable security definer set search_path to ''
as $$
  select p.no, p.grup, p.ad, p.unvan, p.konum, p.uzmanlik, p.kurum, p.pozisyon, p.egitim, p.biyografi, p.calismalar,
    p.linkedin, p.kurum_link, p.sosyal_link, p.foto, p.logo,
    array(select x from unnest(y.alanlar) x where x <> all (y.ai_adina) order by x)
  from public.juri_profil p join public.juri_yetki y on y.no = p.no
  order by p.no
$$;
revoke all on function public.juri_profil_genel() from public;
grant execute on function public.juri_profil_genel() to anon, authenticated;

-- Fotoğraf ve kurum logosu: aynı özel "profil-foto" kovası (kova özel kalır). Herkese yalnızca yayımlanmış jüri görselleri imzalı bağlantıyla açılır.
create or replace function ozel.juri_gorseli_mi(p_ad text) returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.juri_profil where foto = p_ad or logo = p_ad) $$;
revoke all on function ozel.juri_gorseli_mi(text) from public;
grant usage on schema ozel to anon;
grant execute on function ozel.juri_gorseli_mi(text) to anon, authenticated;
create policy juri_gorsel_oku on storage.objects for select to anon, authenticated
  using (bucket_id = 'profil-foto' and name like 'juri-%' and ozel.juri_gorseli_mi(name));
create policy juri_gorsel_ekle on storage.objects for insert to authenticated
  with check (bucket_id = 'profil-foto' and (storage.foldername(name))[1] = 'juri-' || (select ozel.juri_nom()) and not (select ozel.misafir_mi()));
create policy juri_gorsel_sil on storage.objects for delete to authenticated
  using (bucket_id = 'profil-foto' and (storage.foldername(name))[1] = 'juri-' || (select ozel.juri_nom()) and not (select ozel.misafir_mi()));
