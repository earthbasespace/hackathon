-- Tanıtım takımı (no 12): sayfaları tanıtırken gerçek bir takım gibi giriş yapmak için. Gerçek takımların verisini görmez.
-- Jürinin teslim listesinde ve takımların "bütün takımlar" özetinde görünmez (özette yalnızca kendisi kendini görür).
-- Takımlar sayfası, puanlama ve geri bildirim listesi takım sayısını data/teams.json'dan (11) aldığı için oralarda da yoktur.
alter table public.takimlar add column tanitim boolean not null default false;
alter table public.takimlar drop constraint takimlar_no_check;
alter table public.takimlar add constraint takimlar_no_check check (no between 1 and 12);
insert into public.takimlar (no, ad, tanitim) values (12, 'Takım 12 (örnek)', true);
insert into public.takim_faz (takim_no) values (12);
insert into public.teslim_baglanti (takim_no, alan)
  select 12, a from unnest(array['simulasyon', 'yedek', 'veri', 'sunum', 'gunluk', 'diger1', 'diger2']) a;

create or replace function public.teslim_ozet()
returns table (takim_no int, faz smallint, simulasyon boolean, yedek boolean, veri boolean, sunum boolean, gunluk boolean,
  diger1 boolean, diger2 boolean, guncelleme timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.no, f.faz,
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'simulasyon'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'yedek'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'veri'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'sunum'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'gunluk'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'diger1'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'diger2'), false),
    greatest(max(b.guncelleme), f.guncelleme)
  from public.takimlar t
  left join public.takim_faz f on f.takim_no = t.no
  left join public.teslim_baglanti b on b.takim_no = t.no
  where (select ozel.uye_mi()) and (not t.tanitim or t.no = (select ozel.takimim()))
  group by t.no, f.faz, f.guncelleme
  order by t.no
$$;
