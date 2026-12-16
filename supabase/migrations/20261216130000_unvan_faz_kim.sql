-- 16 Aralık (2): üye listesinde statü (unvan) ve fazı işaretleyen kişi.
-- uyeler.unvan: listeden ad seçilirken parantez içinde görünür (Takım Lideri · YL, Koordinatör · DR, Lisans, Genç Kâşif ...).
-- faz_bitis.kim: fazı "bitirdim" diye işaretleyen kişi (takımın üye listesinden). Son biten fazın kişisi Teslim'de görünür.

alter table public.uyeler add column unvan text check (char_length(unvan) <= 60);

alter table public.faz_bitis add column kim text not null check (char_length(btrim(kim)) between 2 and 80);
grant insert (kim) on public.faz_bitis to authenticated;
grant update (kim) on public.faz_bitis to authenticated;
alter table public.takim_faz add column kim text;

create or replace function ozel.faz_bitis_damgala()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.takim_no := ozel.takimim();
    if new.takim_no is null then raise exception 'yalniz-takim' using errcode = '42501'; end if;
  else
    new.takim_no := old.takim_no; new.faz := old.faz;
  end if;
  new.kim := btrim(new.kim);
  if exists (select 1 from public.uyeler where takim_no = new.takim_no)
     and not exists (select 1 from public.uyeler where takim_no = new.takim_no and ad = new.kim) then
    raise exception 'ad-listede-yok' using errcode = 'P0001';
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

create or replace function ozel.faz_esitle()
returns trigger language plpgsql security definer set search_path = '' as $$
declare no int := coalesce(new.takim_no, old.takim_no); f smallint; z timestamptz; k text;
begin
  select b.faz, b.bitis, b.kim into f, z, k from public.faz_bitis b where b.takim_no = no order by b.faz desc limit 1;
  update public.takim_faz set faz = f, guncelleme = coalesce(z, now()), kim = k where takim_no = no;
  return null;
end $$;

drop function public.teslim_ozet();
create function public.teslim_ozet()
returns table (takim_no int, faz smallint, simulasyon boolean, yedek boolean, veri boolean, sunum boolean, gunluk boolean,
  diger1 boolean, diger2 boolean, guncelleme timestamptz, faz_zaman timestamptz, faz_elle boolean, faz_kim text)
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
    (select fb.elle from public.faz_bitis fb where fb.takim_no = t.no and fb.faz = f.faz),
    case when f.faz is not null then f.kim end
  from public.takimlar t
  left join public.takim_faz f on f.takim_no = t.no
  left join public.teslim_baglanti b on b.takim_no = t.no
  where (select ozel.uye_mi()) and (not t.tanitim or t.no = (select ozel.takimim()))
  group by t.no, f.faz, f.guncelleme, f.kim
  order by t.no
$$;
revoke all on function public.teslim_ozet() from public, anon;
grant execute on function public.teslim_ozet() to authenticated;

-- Sık sorulanlar: soranın statüsü de (yalnızca girişli hesaplara, adla birlikte) döner.
drop function public.sss_sorular();
create function public.sss_sorular()
returns table (id bigint, secilen_takim int, ad text, unvan text, konu text, kime text, soru text, zaman timestamptz, duzenlendi timestamptz,
  cevap text, cevaplayan text, cevap_zaman timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.secilen_takim,
    case when (select auth.uid()) is not null then s.ad end,
    case when (select auth.uid()) is not null then (select u.unvan from public.uyeler u where u.takim_no = s.secilen_takim and u.ad = s.ad limit 1) end,
    s.konu, s.kime, s.soru, s.zaman, s.duzenlendi, s.cevap, s.cevaplayan, s.cevap_zaman
  from public.soru s
  left join public.takimlar t on t.no = s.takim_no
  where not coalesce(t.tanitim, false) or s.takim_no = (select ozel.takimim()) or (select ozel.juri_mi())
  order by s.zaman desc
  limit 2000
$$;
revoke all on function public.sss_sorular() from public;
grant execute on function public.sss_sorular() to anon, authenticated;
