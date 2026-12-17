-- Dashboard zaman ekseni: her biten fazın bitiş zamanı ve her teslim alanının son güncellemesi.
-- Yine yalnızca takım numarası, faz numarası, alan adı ve zaman döner; bağlantı içeriği ve kişi adı dönmez.
drop function if exists public.siralama();
create function public.siralama()
returns table (takim_no integer, faz smallint, faz_zaman timestamptz, teslim_sayisi integer, son_teslim timestamptz,
  fazlar jsonb, teslimler jsonb)
language sql stable security definer set search_path to ''
as $$
  select t.no,
    f.faz,
    case when f.faz is not null then f.guncelleme end,
    (select count(*) from public.teslim_baglanti b
      where b.takim_no = t.no and b.url <> '' and b.alan in ('simulasyon', 'yedek', 'veri', 'sunum'))::integer,
    (select max(b.guncelleme) from public.teslim_baglanti b
      where b.takim_no = t.no and b.url <> '' and b.alan in ('simulasyon', 'yedek', 'veri', 'sunum')),
    coalesce((select jsonb_agg(jsonb_build_object('faz', z.faz, 'bitis', z.bitis, 'elle', z.elle) order by z.faz)
      from public.faz_bitis z where z.takim_no = t.no), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object('alan', b.alan, 'zaman', b.guncelleme) order by b.guncelleme)
      from public.teslim_baglanti b
      where b.takim_no = t.no and b.url <> '' and b.alan in ('simulasyon', 'yedek', 'veri', 'sunum')), '[]'::jsonb)
  from public.takimlar t
  left join public.takim_faz f on f.takim_no = t.no
  where not t.tanitim or t.no = (select ozel.takimim())
  order by t.no
$$;
revoke all on function public.siralama() from public;
grant execute on function public.siralama() to anon, authenticated;
