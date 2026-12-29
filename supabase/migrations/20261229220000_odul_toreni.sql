-- Ödül töreni: takımlar ve jüriler girince yalnızca iki sayfa görür (Ödül töreni, Ödül töreni teslim). Tam yetkili dört jüride (2, 4, 5, 12) değişiklik yok.
-- Hiçbir kayıt silinmez ya da değişmez; öteki sayfaların verisi bu hesaplara dönmez.
-- JÜRİLERE ESKİ YETKİYİ GERİ VERMEK: ozel.yalniz_odul() → false (istemci: giris-ayar.js → yalnizOdul: false).
create or replace function ozel.yalniz_odul() returns boolean language sql immutable set search_path to '' as $$ select true $$;
create or replace function ozel.odul_sinirli() returns boolean language sql stable security definer set search_path to '' as $$
  select ozel.yalniz_odul() and not ozel.icerik_tam() and not ozel.geri_okur_mu() $$;
create or replace function ozel.juri_hesabi() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiller where kullanici_id = (select auth.uid()) and rol = 'juri' and not misafir) $$;

create or replace function ozel.uye_mi() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiller where kullanici_id = (select auth.uid()) and ((rol = 'juri' and not misafir) or ozel.takim_girisi_acik())) and not ozel.odul_sinirli() $$;
create or replace function ozel.juri_mi() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.profiller where kullanici_id = (select auth.uid()) and rol = 'juri' and (not misafir or ozel.takim_girisi_acik())) and not ozel.odul_sinirli() $$;
create or replace function ozel.juri_nom() returns smallint language sql stable security definer set search_path to '' as $$
  select no from public.juri_yetki where kullanici_id = (select auth.uid()) and not ozel.odul_sinirli() $$;
create or replace function ozel.juri_alanim(p_alan text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.juri_yetki y join public.profiller p using (kullanici_id)
    where y.kullanici_id = (select auth.uid()) and p.rol = 'juri' and not p.misafir and p_alan = any (y.alanlar)) and not ozel.odul_sinirli() $$;
-- Girişteki onay kaydı bütün jüri hesaplarında yazılabilsin.
alter policy juri_onay_ekle on public.juri_onay with check (kullanici_id = (select auth.uid()) and (select ozel.juri_hesabi()));

-- Yüklemeler. sahip: 'takim-5' ya da 'juri-3'. Takım: showreel, gameplay, sunum (ödül kabul sunumu); jüri: takdim (ödül takdim sunumu).
create or replace function ozel.odul_sahibim() returns text language sql stable security definer set search_path to '' as $$
  select case when p.rol = 'takim' then 'takim-' || p.takim_no when y.no is not null then 'juri-' || y.no end
  from public.profiller p left join public.juri_yetki y on y.kullanici_id = p.kullanici_id
  where p.kullanici_id = (select auth.uid()) and not p.misafir $$;
create or replace function ozel.odul_gorur() returns boolean language sql stable security definer set search_path to '' as $$
  select ozel.icerik_tam() or ozel.geri_okur_mu() $$;
create or replace function ozel.odul_alani(p_sahip text, p_alan text) returns boolean language sql immutable set search_path to '' as $$
  select coalesce(case when p_sahip like 'takim-%' then p_alan in ('showreel', 'gameplay', 'sunum') when p_sahip like 'juri-%' then p_alan = 'takdim' end, false) $$;

create table public.odul_teslim (
  sahip text not null check (sahip ~ '^(takim|juri)-[0-9]{1,2}$'),
  alan text not null,
  url text not null default '' check (url = '' or (char_length(url) <= 2000 and url ~ '^https://[^[:space:]<>"]+$')),
  dosya text not null default '',
  dosya_ad text not null default '' check (char_length(dosya_ad) <= 200),
  guncelleme timestamptz not null default now(),
  primary key (sahip, alan),
  check (ozel.odul_alani(sahip, alan))
);
create table public.odul_gecmis (
  id bigint generated always as identity primary key,
  sahip text not null, alan text not null, url text not null, dosya text not null, dosya_ad text not null, zaman timestamptz not null default now()
);
alter table public.odul_teslim enable row level security;
alter table public.odul_gecmis enable row level security;   -- kural yok: yalnızca veritabanı yöneticisi okur
revoke all on public.odul_teslim, public.odul_gecmis from anon, authenticated;
grant select on public.odul_teslim to authenticated;
create policy odul_oku on public.odul_teslim for select to authenticated
  using (sahip = (select ozel.odul_sahibim()) or (select ozel.odul_gorur()));

-- null: değişmesin, '': kaldır. Her kayıt odul_gecmis'te de durur.
create or replace function public.odul_kaydet(p_alan text, p_url text default null, p_dosya text default null, p_dosya_ad text default null)
returns public.odul_teslim language plpgsql security definer set search_path to '' as $$
declare s text := ozel.odul_sahibim(); r public.odul_teslim;
begin
  if s is null or not ozel.odul_alani(s, p_alan) then raise exception 'yetki-yok' using errcode = '42501'; end if;
  if coalesce(p_dosya, '') <> '' and (p_dosya not like s || '/' || p_alan || '/%'
      or not exists (select 1 from storage.objects o where o.bucket_id = 'odul-toreni' and o.name = p_dosya)) then
    raise exception 'dosya' using errcode = 'P0001';
  end if;
  insert into public.odul_teslim as t (sahip, alan, url, dosya, dosya_ad)
    values (s, p_alan, coalesce(btrim(p_url), ''), coalesce(p_dosya, ''), case when coalesce(p_dosya, '') = '' then '' else left(coalesce(p_dosya_ad, ''), 200) end)
  on conflict (sahip, alan) do update set url = coalesce(btrim(p_url), t.url), dosya = coalesce(p_dosya, t.dosya),
    dosya_ad = case when p_dosya is null then t.dosya_ad else excluded.dosya_ad end, guncelleme = now()
  returning * into r;
  insert into public.odul_gecmis (sahip, alan, url, dosya, dosya_ad) values (r.sahip, r.alan, r.url, r.dosya, r.dosya_ad);
  return r;
end $$;
revoke all on function public.odul_kaydet(text, text, text, text) from public, anon;
grant execute on function public.odul_kaydet(text, text, text, text) to authenticated;

-- Dosyalar özel kovada; dosya başına 50 MB, kova toplamı 800 MB (ücretsiz plan sınırı 1 GB), alan başına en çok 10 dosya. Silme yok.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('odul-toreni', 'odul-toreni', false, 52428800,
  array['application/pdf', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do nothing;
create or replace function ozel.odul_yer_var(p_ad text) returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce(sum((o.metadata->>'size')::bigint), 0) < 838860800
    and count(*) filter (where o.name like split_part(p_ad, '/', 1) || '/' || split_part(p_ad, '/', 2) || '/%') < 10
  from storage.objects o where o.bucket_id = 'odul-toreni' $$;
create policy odul_dosya_oku on storage.objects for select to authenticated
  using (bucket_id = 'odul-toreni' and (split_part(name, '/', 1) = (select ozel.odul_sahibim()) or (select ozel.odul_gorur())));
create policy odul_dosya_ekle on storage.objects for insert to authenticated
  with check (bucket_id = 'odul-toreni' and split_part(name, '/', 1) = (select ozel.odul_sahibim())
    and ozel.odul_alani(split_part(name, '/', 1), split_part(name, '/', 2)) and array_length(string_to_array(name, '/'), 1) = 3 and ozel.odul_yer_var(name));

revoke all on function ozel.yalniz_odul(), ozel.odul_sinirli(), ozel.juri_hesabi(), ozel.odul_sahibim(), ozel.odul_gorur(), ozel.odul_alani(text, text), ozel.odul_yer_var(text) from public;
grant execute on function ozel.yalniz_odul(), ozel.odul_sinirli(), ozel.juri_hesabi(), ozel.odul_sahibim(), ozel.odul_gorur(), ozel.odul_alani(text, text), ozel.odul_yer_var(text) to anon, authenticated;
