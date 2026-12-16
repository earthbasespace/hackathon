-- Dashboard sıralaması (Hesabım ve Takımlar): takım başına yalnızca sayılar ve zamanlar.
-- Bağlantıların kendisi, kişi adları ve dosya içeriği dönmez. Tanıtım takımı yalnızca kendisine görünür.
create or replace function public.siralama()
returns table (takim_no integer, faz smallint, faz_zaman timestamptz, teslim_sayisi integer, son_teslim timestamptz)
language sql stable security definer set search_path to ''
as $$
  select t.no,
    f.faz,
    case when f.faz is not null then f.guncelleme end,
    count(*) filter (where b.url <> '' and b.alan in ('simulasyon', 'yedek', 'veri', 'sunum'))::integer,
    max(b.guncelleme) filter (where b.url <> '' and b.alan in ('simulasyon', 'yedek', 'veri', 'sunum'))
  from public.takimlar t
  left join public.takim_faz f on f.takim_no = t.no
  left join public.teslim_baglanti b on b.takim_no = t.no
  where not t.tanitim or t.no = (select ozel.takimim())
  group by t.no, f.faz, f.guncelleme
  order by t.no
$$;
revoke all on function public.siralama() from public;
grant execute on function public.siralama() to anon, authenticated;
