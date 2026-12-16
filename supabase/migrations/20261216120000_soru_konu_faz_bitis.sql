-- 16 Aralık: soru-cevap ve faz takibi.
-- 1) Soru: konu (faz ya da menü başlığı) ve "kime" eklendi. Bütün sorular (cevaplanan ya da bekleyen) Sık sorulanlarda
--    herkese görünür; "yalnızca soran takım" seçeneği kalktı. Soranın adı yalnızca girişli hesaplara döner.
-- 2) Faz bitişi: takım Fazlar sayfasında "Fazı bitirdim" deyince zaman sunucuda damgalanır (ya da takım elle girer).
--    Takımın en yüksek biten fazı ve zamanı Teslim'deki "takımın fazı"na kendiliğinden yazılır.

-- ---------- 1) Soru ----------
alter table public.soru
  add column konu text not null default 'diger' check (konu in ('faz-0', 'faz-1', 'faz-2', 'faz-3', 'faz-4', 'faz-5', 'faz-6', 'faz-7',
    'yonerge', 'brief', 'kaynaklar', 'takimlar', 'adimlar', 'takvim', 'degerlendirme', 'takim-rolleri', 'referanslar', 'medya', 'teslim', 'diger')),
  add column kime text check (char_length(btrim(kime)) between 1 and 120);

update public.soru set herkese_acik = true where not herkese_acik;

grant insert (konu, kime) on public.soru to authenticated;
grant update (konu, kime) on public.soru to authenticated;
revoke update (herkese_acik) on public.soru from authenticated;

create or replace function ozel.soru_degis()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.kullanici_id := old.kullanici_id; new.takim_no := old.takim_no; new.etiket := old.etiket; new.zaman := old.zaman;
  new.herkese_acik := true;
  new.kime := nullif(btrim(new.kime), '');
  if ozel.juri_mi() then
    if new.ad is distinct from old.ad or new.secilen_takim is distinct from old.secilen_takim then
      raise exception 'degistirilemez' using errcode = '42501';
    end if;
    new.cevaplayan := nullif(btrim(new.cevaplayan), '');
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
    if new.cevap is not null or new.cevaplayan is not null then
      raise exception 'yalniz-juri' using errcode = '42501';
    end if;
    new.cevap_zaman := null;
    new.duzenlendi := now();
  end if;
  return new;
end $$;

create or replace function ozel.soru_ekle()
returns trigger language plpgsql security definer set search_path = '' as $$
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
  new.herkese_acik := true;
  new.kime := nullif(btrim(new.kime), '');
  return new;
end $$;

-- Sık sorulanlar listesi: herkes okur. Tanıtım takımının soruları yalnızca o takıma ve jüriye döner.
create function public.sss_sorular()
returns table (id bigint, secilen_takim int, ad text, konu text, kime text, soru text, zaman timestamptz, duzenlendi timestamptz,
  cevap text, cevaplayan text, cevap_zaman timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.secilen_takim, case when (select auth.uid()) is not null then s.ad end, s.konu, s.kime, s.soru, s.zaman, s.duzenlendi,
    s.cevap, s.cevaplayan, s.cevap_zaman
  from public.soru s
  left join public.takimlar t on t.no = s.takim_no
  where not coalesce(t.tanitim, false) or s.takim_no = (select ozel.takimim()) or (select ozel.juri_mi())
  order by s.zaman desc
  limit 2000
$$;
revoke all on function public.sss_sorular() from public;
grant execute on function public.sss_sorular() to anon, authenticated;

-- ---------- 2) Faz bitişi ----------
create table public.faz_bitis (
  takim_no int not null references public.takimlar (no),
  faz smallint not null check (faz between 0 and 7),
  bitis timestamptz not null,
  elle boolean not null default false,
  kayit timestamptz not null default now(),
  primary key (takim_no, faz)
);
alter table public.faz_bitis enable row level security;
revoke all on public.faz_bitis from anon, authenticated;
grant select, delete on public.faz_bitis to authenticated;
grant insert (faz, bitis, elle) on public.faz_bitis to authenticated;
grant update (bitis, elle) on public.faz_bitis to authenticated;
grant all on public.faz_bitis to service_role;

create policy faz_bitis_oku on public.faz_bitis for select to authenticated
  using (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()));
create policy faz_bitis_ekle on public.faz_bitis for insert to authenticated
  with check (takim_no = (select ozel.takimim()));
create policy faz_bitis_duzenle on public.faz_bitis for update to authenticated
  using (takim_no = (select ozel.takimim())) with check (takim_no = (select ozel.takimim()));
create policy faz_bitis_sil on public.faz_bitis for delete to authenticated
  using (takim_no = (select ozel.takimim()));

-- Takım numarası hesaptan gelir. Elle girilmemişse zaman sunucunun saatidir; elle girilen zaman 1 Aralık ile şimdi arasında olmalı.
create function ozel.faz_bitis_damgala()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.takim_no := ozel.takimim();
    if new.takim_no is null then raise exception 'yalniz-takim' using errcode = '42501'; end if;
  else
    new.takim_no := old.takim_no; new.faz := old.faz;
  end if;
  if not new.elle or new.bitis is null then
    new.elle := false;
    new.bitis := case when tg_op = 'UPDATE' and not old.elle then old.bitis else now() end;
  elsif new.bitis < timestamptz '2026-12-01 00:00+03' or new.bitis > now() + interval '2 minutes' then
    raise exception 'gecersiz-zaman' using errcode = '22007';
  end if;
  new.kayit := now();
  return new;
end $$;
create trigger faz_bitis_damgala before insert or update on public.faz_bitis
  for each row execute function ozel.faz_bitis_damgala();

-- Teslim'deki takım fazı = en yüksek biten faz; zamanı o fazın bitiş zamanı.
create function ozel.faz_esitle()
returns trigger language plpgsql security definer set search_path = '' as $$
declare no int := coalesce(new.takim_no, old.takim_no); f smallint; z timestamptz;
begin
  select b.faz, b.bitis into f, z from public.faz_bitis b where b.takim_no = no order by b.faz desc limit 1;
  update public.takim_faz set faz = f, guncelleme = coalesce(z, now()) where takim_no = no;
  return null;
end $$;
create trigger faz_esitle after insert or update or delete on public.faz_bitis
  for each row execute function ozel.faz_esitle();

-- faz_esitle'nin yazdığı zaman korunur; elle değişiklikte (artık yalnızca servis) şimdiki zaman yazılır.
create or replace function ozel.faz_damgala()
returns trigger language plpgsql set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return new; end if;
  if new.faz is distinct from old.faz then new.guncelleme := now(); end if;
  return new;
end $$;

-- Teslim sayfasındaki faz seçimi kalktı: faz yalnızca Fazlar sayfasından gelir.
revoke update (faz) on public.takim_faz from authenticated;

revoke all on function ozel.faz_bitis_damgala(), ozel.faz_esitle() from public;

-- Bütün takımlar tablosu: faz zamanı ve elle girilip girilmediği de döner.
drop function public.teslim_ozet();
create function public.teslim_ozet()
returns table (takim_no int, faz smallint, simulasyon boolean, yedek boolean, veri boolean, sunum boolean, gunluk boolean,
  diger1 boolean, diger2 boolean, guncelleme timestamptz, faz_zaman timestamptz, faz_elle boolean)
language sql stable security definer set search_path = '' as $$
  select t.no, f.faz,
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'simulasyon'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'yedek'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'veri'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'sunum'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'gunluk'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'diger1'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'diger2'), false),
    greatest(max(b.guncelleme), f.guncelleme),
    case when f.faz is not null then f.guncelleme end,
    (select fb.elle from public.faz_bitis fb where fb.takim_no = t.no and fb.faz = f.faz)
  from public.takimlar t
  left join public.takim_faz f on f.takim_no = t.no
  left join public.teslim_baglanti b on b.takim_no = t.no
  where (select ozel.uye_mi()) and (not t.tanitim or t.no = (select ozel.takimim()))
  group by t.no, f.faz, f.guncelleme
  order by t.no
$$;
revoke all on function public.teslim_ozet() from public, anon;
grant execute on function public.teslim_ozet() to authenticated;
