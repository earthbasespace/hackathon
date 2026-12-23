-- Teslim Paketi ve Yükle: beş yeni alan (showreel, pitch, kurallar, konsept, rapor). Yalnızca ekleme:
-- var olan teslim_baglanti satırları ve alan adları değişmez (AI APP = simulasyon, GAMEPLAY = yedek).
create table public.teslim_ek (
  takim_no integer not null references public.takimlar(no),
  alan text not null check (alan in ('showreel', 'pitch', 'kurallar', 'konsept', 'rapor')),
  url text not null default '' check (url = '' or (char_length(url) <= 2000 and url ~ '^https://[^[:space:]<>"]+$')),
  guncelleme timestamptz,
  primary key (takim_no, alan)
);
insert into public.teslim_ek (takim_no, alan)
  select t.no, a from public.takimlar t cross join unnest(array['showreel', 'pitch', 'kurallar', 'konsept', 'rapor']) a;

create trigger teslim_ek_kaydet before update on public.teslim_ek for each row execute function ozel.teslim_kaydet();   -- geçmiş aynı tabloda: teslim_gecmis

alter table public.teslim_ek enable row level security;
revoke all on public.teslim_ek from anon, authenticated;
grant select on public.teslim_ek to authenticated;
grant update (url) on public.teslim_ek to authenticated;
create policy teslim_ek_oku on public.teslim_ek for select to authenticated
  using (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()));
create policy teslim_ek_yaz on public.teslim_ek for update to authenticated
  using (takim_no = (select ozel.takimim()) and not (select ozel.misafir_mi())) with check (takim_no = (select ozel.takimim()));

-- Teslim sayfasındaki dokuz alan (iki tablo birlikte); yalnızca aşağıdaki işlevler okur.
create view ozel.teslim_dolu as
  select takim_no, alan, guncelleme from public.teslim_baglanti where url <> ''
  union all
  select takim_no, alan, guncelleme from public.teslim_ek where url <> '';
revoke all on ozel.teslim_dolu from public, anon, authenticated;

-- Bütün takımların durumu: bağlantı değeri dönmez, yalnızca dolu alan adları. (teslim_ozet eski sayfalar için durur.)
create function public.teslim_durum()
returns table (takim_no integer, faz smallint, alanlar text[], guncelleme timestamptz, faz_zaman timestamptz, faz_elle boolean, faz_kim text)
language sql stable security definer set search_path to '' as $$
  select t.no, f.faz,
    coalesce((select array_agg(d.alan) from ozel.teslim_dolu d where d.takim_no = t.no), '{}'),
    greatest((select max(b.guncelleme) from public.teslim_baglanti b where b.takim_no = t.no), (select max(e.guncelleme) from public.teslim_ek e where e.takim_no = t.no), f.guncelleme),
    case when f.faz is not null then f.guncelleme end,
    (select fb.elle from public.faz_bitis fb where fb.takim_no = t.no and fb.faz = f.faz),
    case when f.faz is not null then f.kim end
  from public.takimlar t
  left join public.takim_faz f on f.takim_no = t.no
  where (select ozel.uye_mi()) and (not t.tanitim or t.no = (select ozel.takimim()))
  order by t.no
$$;
revoke all on function public.teslim_durum() from public, anon;
grant execute on function public.teslim_durum() to authenticated;

-- Herkese açık sıralama: teslimat dokuz alan üzerinden sayılır. Dönüş biçimi aynı.
create or replace function public.siralama()
returns table (takim_no integer, faz smallint, faz_zaman timestamptz, teslim_sayisi integer, son_teslim timestamptz, fazlar jsonb, teslimler jsonb)
language sql stable security definer set search_path to '' as $$
  with d as (
    select * from ozel.teslim_dolu
    where alan in ('simulasyon', 'yedek', 'showreel', 'pitch', 'sunum', 'veri', 'kurallar', 'konsept', 'rapor')
  )
  select t.no,
    f.faz,
    case when f.faz is not null then f.guncelleme end,
    (select count(*) from d where d.takim_no = t.no)::integer,
    (select max(d.guncelleme) from d where d.takim_no = t.no),
    coalesce((select jsonb_agg(jsonb_build_object('faz', z.faz, 'bitis', z.bitis, 'elle', z.elle) order by z.faz)
      from public.faz_bitis z where z.takim_no = t.no), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('alan', d.alan, 'zaman', d.guncelleme) order by d.guncelleme)
      from d where d.takim_no = t.no), '[]'::jsonb)
  from public.takimlar t
  left join public.takim_faz f on f.takim_no = t.no
  where not t.tanitim or t.no = (select ozel.takimim())
  order by t.no
$$;
