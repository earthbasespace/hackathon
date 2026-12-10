-- Giriş sistemi: profiller, takımlar, faz, teslim bağlantıları, geçmiş.
-- Bu dosyada gizli bilgi yoktur. Hesapları scripts/hesap-olustur.py açar.
-- İlke: anon hiçbir teslim verisini göremez; takım yalnızca kendi satırını okur ve günceller;
-- jüri hepsini okur, hiçbir şey yazamaz; satır ekleme ve silme kimseye açık değildir.

create schema if not exists ozel;
revoke all on schema ozel from public;

create table public.takimlar (
  no int primary key check (no between 1 and 11),
  ad text not null
);

create table public.profiller (
  kullanici_id uuid primary key references auth.users (id) on delete cascade,
  rol text not null check (rol in ('takim', 'juri')),
  takim_no int references public.takimlar (no),
  check ((rol = 'takim') = (takim_no is not null))
);
create index profiller_takim_no on public.profiller (takim_no);

create table public.takim_faz (
  takim_no int primary key references public.takimlar (no),
  faz smallint check (faz between 0 and 7),
  guncelleme timestamptz
);

create table public.teslim_baglanti (
  takim_no int not null references public.takimlar (no),
  alan text not null check (alan in ('simulasyon', 'yedek', 'veri', 'sunum', 'gunluk', 'diger1', 'diger2')),
  url text not null default '' check (url = '' or (char_length(url) <= 2000 and url ~ '^https://[^[:space:]<>"]+$')),
  guncelleme timestamptz,
  primary key (takim_no, alan)
);

create table public.teslim_gecmis (
  id bigint generated always as identity primary key,
  takim_no int not null references public.takimlar (no),
  alan text not null,
  eski_url text not null,
  yeni_url text not null,
  zaman timestamptz not null default now()
);
create index teslim_gecmis_takim on public.teslim_gecmis (takim_no, zaman desc);

-- Takımlar sayfası: hangi sayfanın gerçek içeriği yüklendi? 0 = özet. Herkese açık tek tablo; ad içermez.
create table public.takim_sayfa (
  no int primary key check (no between 0 and 11),
  hazir boolean not null default false
);

insert into public.takimlar (no, ad) select n, 'Takım ' || n from generate_series(1, 11) n;
insert into public.takim_faz (takim_no) select no from public.takimlar;
insert into public.teslim_baglanti (takim_no, alan)
  select no, a from public.takimlar, unnest(array['simulasyon', 'yedek', 'veri', 'sunum', 'gunluk', 'diger1', 'diger2']) a;
insert into public.takim_sayfa (no) select generate_series(0, 11);

-- Politikaların kullandığı yardımcılar (API'ye açık olmayan şemada).
create function ozel.takimim() returns int language sql stable security definer set search_path = '' as
$$ select takim_no from public.profiller where kullanici_id = (select auth.uid()) and rol = 'takim' $$;
create function ozel.juri_mi() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiller where kullanici_id = (select auth.uid()) and rol = 'juri') $$;
create function ozel.uye_mi() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiller where kullanici_id = (select auth.uid())) $$;

-- Değişiklikte zaman damgası ve geçmiş kaydı. Aynı değer yazılırsa hiçbir şey değişmez.
create function ozel.teslim_kaydet() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.url := btrim(new.url);
  if new.url is distinct from old.url then
    new.guncelleme := now();
    insert into public.teslim_gecmis (takim_no, alan, eski_url, yeni_url)
      values (old.takim_no, old.alan, old.url, new.url);
  end if;
  return new;
end $$;
create trigger teslim_kaydet before update on public.teslim_baglanti
  for each row execute function ozel.teslim_kaydet();

create function ozel.faz_damgala() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.faz is distinct from old.faz then new.guncelleme := now(); end if;
  return new;
end $$;
create trigger faz_damgala before update on public.takim_faz
  for each row execute function ozel.faz_damgala();

revoke all on all functions in schema ozel from public;
grant usage on schema ozel to authenticated;
grant execute on function ozel.takimim(), ozel.juri_mi(), ozel.uye_mi() to authenticated;

-- Yetkiler: önce hepsini kaldır, sonra yalnızca gerekeni ver.
revoke all on public.takimlar, public.profiller, public.takim_faz, public.teslim_baglanti,
  public.teslim_gecmis, public.takim_sayfa from anon, authenticated;
grant select on public.takimlar, public.profiller, public.takim_faz, public.teslim_baglanti,
  public.teslim_gecmis, public.takim_sayfa to authenticated;
grant select on public.takim_sayfa to anon;
grant update (url) on public.teslim_baglanti to authenticated;
grant update (faz) on public.takim_faz to authenticated;
grant all on public.takimlar, public.profiller, public.takim_faz, public.teslim_baglanti,
  public.teslim_gecmis, public.takim_sayfa to service_role;

alter table public.takimlar enable row level security;
alter table public.profiller enable row level security;
alter table public.takim_faz enable row level security;
alter table public.teslim_baglanti enable row level security;
alter table public.teslim_gecmis enable row level security;
alter table public.takim_sayfa enable row level security;

create policy profil_kendi on public.profiller for select to authenticated
  using (kullanici_id = (select auth.uid()));
create policy takim_oku on public.takimlar for select to authenticated
  using (no = (select ozel.takimim()) or (select ozel.juri_mi()));
create policy faz_oku on public.takim_faz for select to authenticated
  using (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()));
create policy faz_yaz on public.takim_faz for update to authenticated
  using (takim_no = (select ozel.takimim())) with check (takim_no = (select ozel.takimim()));
create policy teslim_oku on public.teslim_baglanti for select to authenticated
  using (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()));
create policy teslim_yaz on public.teslim_baglanti for update to authenticated
  using (takim_no = (select ozel.takimim())) with check (takim_no = (select ozel.takimim()));
create policy gecmis_oku on public.teslim_gecmis for select to authenticated
  using (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()));
create policy sayfa_oku on public.takim_sayfa for select to anon, authenticated using (true);
