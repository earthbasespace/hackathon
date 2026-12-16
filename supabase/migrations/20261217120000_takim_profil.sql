-- Takım ve üye profilleri (Takımlar pop-up'ı, düzenleme Hesabım'da).
-- Yazma: yalnızca kendi takımının hesabı (misafir yazamaz). Okuma:
--   takim_profil.ad / kunye / mini_aciklama: herkese açık (takim_profil_genel() RPC'si; tablo doğrudan yalnızca girişlilere)
--   takım fotoğrafı, üye profilleri (ad, statü, faz, tanıtım, fotoğraf): yalnızca girişli hesaplar.
-- Fotoğraflar özel "profil-foto" kovasında; istemci en çok 400 px'e küçültür, kova 200 KB üstünü reddeder.
-- K12 (reşit olmayan) üyenin fotoğrafı ve lise takımının takım fotoğrafı varsayılan olarak kapalıdır (ozel.k12_foto_izinli()).
-- Ücretsiz plan: ~150 üye × en çok 200 KB + 11 takım × 200 KB < 33 MB (tipik 40–80 KB ile ~10 MB).

create table if not exists public.takim_profil (
  takim_no integer primary key references public.takimlar(no) on delete cascade,
  ad text check (char_length(ad) between 1 and 60),
  kunye text check (char_length(kunye) <= 160),
  mini_aciklama text check (char_length(mini_aciklama) <= 300),
  foto text check (foto ~ '^takim-[0-9]{1,2}/takim\.(jpg|webp)$'),
  guncelleme timestamptz not null default now()
);

create table if not exists public.uye_profil (
  takim_no integer not null references public.takimlar(no) on delete cascade,
  ad text not null check (char_length(ad) between 2 and 80),
  faz text check (char_length(faz) <= 40),
  tanitim text check (char_length(tanitim) <= 600),
  foto text check (foto ~ '^takim-[0-9]{1,2}/uye-[0-9a-f]{16}\.(jpg|webp)$'),
  guncelleme timestamptz not null default now(),
  primary key (takim_no, ad)
);

alter table public.takim_profil enable row level security;
alter table public.uye_profil enable row level security;

-- K12 fotoğraf izni: hoca karar verene kadar kapalı. Açmak için bu fonksiyon "select true" olacak şekilde değiştirilir.
create or replace function ozel.k12_foto_izinli() returns boolean language sql immutable set search_path to '' as $$ select false $$;

-- K12: statüsü "K12" ile başlayan üye. Lise takımı: K12 takım lideri olan takım.
create or replace function ozel.k12_mi(p_takim integer, p_ad text) returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.uyeler u where u.takim_no = p_takim and u.ad = p_ad and u.unvan like 'K12%') $$;
create or replace function ozel.lise_takimi(p_takim integer) returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.uyeler u where u.takim_no = p_takim and u.unvan = 'K12 · Takım Lideri') $$;
revoke all on function ozel.k12_mi(integer, text), ozel.lise_takimi(integer), ozel.k12_foto_izinli() from public;
grant execute on function ozel.k12_mi(integer, text), ozel.lise_takimi(integer), ozel.k12_foto_izinli() to authenticated;

create or replace function ozel.profil_damgala() returns trigger language plpgsql security definer set search_path to ''
as $$
begin
  new.takim_no := (select ozel.takimim());
  if new.takim_no is null then raise exception 'takim-yok'; end if;
  new.guncelleme := now();
  if tg_table_name = 'uye_profil' then
    if not exists (select 1 from public.uyeler u where u.takim_no = new.takim_no and u.ad = new.ad) then raise exception 'ad-listede-yok'; end if;
    if new.foto is not null and ozel.k12_mi(new.takim_no, new.ad) and not ozel.k12_foto_izinli() then raise exception 'foto-k12'; end if;
    if new.foto is not null and split_part(new.foto, '/', 1) <> 'takim-' || new.takim_no then raise exception 'foto-yol'; end if;
  else
    if new.foto is not null and ozel.lise_takimi(new.takim_no) and not ozel.k12_foto_izinli() then raise exception 'foto-k12'; end if;
    if new.foto is not null and new.foto not like 'takim-' || new.takim_no || '/%' then raise exception 'foto-yol'; end if;
  end if;
  return new;
end $$;

drop trigger if exists takim_profil_damgala on public.takim_profil;
create trigger takim_profil_damgala before insert or update on public.takim_profil for each row execute function ozel.profil_damgala();
drop trigger if exists uye_profil_damgala on public.uye_profil;
create trigger uye_profil_damgala before insert or update on public.uye_profil for each row execute function ozel.profil_damgala();

-- Okuma: girişli hesaplar (takım, jüri, misafir). Tanıtım takımı yalnızca kendisine ve jüriye.
drop policy if exists takim_profil_oku on public.takim_profil;
create policy takim_profil_oku on public.takim_profil for select to authenticated
  using ((select ozel.uye_mi()) and (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()) or not exists (select 1 from public.takimlar t where t.no = takim_no and t.tanitim)));
drop policy if exists uye_profil_oku on public.uye_profil;
create policy uye_profil_oku on public.uye_profil for select to authenticated
  using ((select ozel.uye_mi()) and (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()) or not exists (select 1 from public.takimlar t where t.no = takim_no and t.tanitim)));

-- Yazma: yalnızca kendi takımı; misafir değil.
do $$
declare t text;
begin
  foreach t in array array['takim_profil', 'uye_profil'] loop
    execute format('drop policy if exists %1$s_ekle on public.%1$I', t);
    execute format('create policy %1$s_ekle on public.%1$I for insert to authenticated with check (takim_no = (select ozel.takimim()) and not (select ozel.misafir_mi()))', t);
    execute format('drop policy if exists %1$s_duzenle on public.%1$I', t);
    execute format('create policy %1$s_duzenle on public.%1$I for update to authenticated using (takim_no = (select ozel.takimim()) and not (select ozel.misafir_mi())) with check (takim_no = (select ozel.takimim()))', t);
    execute format('drop policy if exists %1$s_sil on public.%1$I', t);
    execute format('create policy %1$s_sil on public.%1$I for delete to authenticated using (takim_no = (select ozel.takimim()) and not (select ozel.misafir_mi()))', t);
  end loop;
end $$;

revoke all on public.takim_profil, public.uye_profil from anon, authenticated;
-- takim_no ve guncelleme tetikleyicide zorlanır; istemcinin gönderdiği değer yok sayılır.
grant select, insert, update, delete on public.takim_profil, public.uye_profil to authenticated;
grant all on public.takim_profil, public.uye_profil to service_role;

-- Herkese açık: takım adı, künye, mini açıklama ve hiyerarşi sayıları (kişi adı yok).
create or replace function public.takim_profil_genel()
returns table (takim_no integer, ad text, kunye text, mini_aciklama text, dr integer, yl integer, l integer, k12 integer, diger integer)
language sql stable security definer set search_path to ''
as $$
  select t.no, p.ad, p.kunye, p.mini_aciklama,
    count(u.ad) filter (where u.unvan like 'DR%')::integer,
    count(u.ad) filter (where u.unvan like 'YL%')::integer,
    count(u.ad) filter (where u.unvan like 'L ·%')::integer,
    count(u.ad) filter (where u.unvan like 'K12%')::integer,
    count(u.ad) filter (where u.unvan not like 'DR%' and u.unvan not like 'YL%' and u.unvan not like 'L ·%' and u.unvan not like 'K12%')::integer
  from public.takimlar t
  left join public.takim_profil p on p.takim_no = t.no
  left join public.uyeler u on u.takim_no = t.no
  where not t.tanitim or t.no = (select ozel.takimim())
  group by t.no, p.ad, p.kunye, p.mini_aciklama
  order by t.no
$$;
revoke all on function public.takim_profil_genel() from public;
grant execute on function public.takim_profil_genel() to anon, authenticated;

-- Fotoğraf kovası: özel, 200 KB, yalnızca JPEG/WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profil-foto', 'profil-foto', false, 204800, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 204800, allowed_mime_types = array['image/jpeg', 'image/webp'];

drop policy if exists profil_foto_oku on storage.objects;
create policy profil_foto_oku on storage.objects for select to authenticated
  using (bucket_id = 'profil-foto' and (select ozel.uye_mi()));
drop policy if exists profil_foto_ekle on storage.objects;
create policy profil_foto_ekle on storage.objects for insert to authenticated
  with check (bucket_id = 'profil-foto' and (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()) and not (select ozel.misafir_mi()));
drop policy if exists profil_foto_duzenle on storage.objects;
create policy profil_foto_duzenle on storage.objects for update to authenticated
  using (bucket_id = 'profil-foto' and (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()) and not (select ozel.misafir_mi()))
  with check (bucket_id = 'profil-foto' and (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()));
drop policy if exists profil_foto_sil on storage.objects;
create policy profil_foto_sil on storage.objects for delete to authenticated
  using (bucket_id = 'profil-foto' and (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()) and not (select ozel.misafir_mi()));
