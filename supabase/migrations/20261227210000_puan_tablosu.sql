-- Puan tablosu: bütün jürilerin kriter puanları ad ad. Yalnızca juri_yetki.puan_tablosu = true olan jüri okur (şimdilik 2 numara, organizatör kararı);
-- başka jüri eklemek: update public.juri_yetki set puan_tablosu = true where no = …; Salt okunur: puanlara ve mevcut kurallara dokunmaz, yazılı notlar dönmez.
alter table public.juri_yetki add column puan_tablosu boolean not null default false;
update public.juri_yetki set puan_tablosu = true where no = 2;

create or replace function ozel.puan_tablosu_mi() returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.juri_yetki y join public.profiller p using (kullanici_id)
  where y.kullanici_id = (select auth.uid()) and p.rol = 'juri' and not p.misafir and y.puan_tablosu) $$;
revoke all on function ozel.puan_tablosu_mi() from public;
grant execute on function ozel.puan_tablosu_mi() to authenticated;

-- Tek json döner (satır sınırına takılmasın). puanlar: [jüri no, takım no, kategori, kriter, puan]. Yetkisize null.
create or replace function public.juri_puan_tablosu() returns jsonb language sql stable security definer set search_path to ''
as $$ select case when (select ozel.puan_tablosu_mi()) then jsonb_build_object(
  'juriler', coalesce((select jsonb_agg(jsonb_build_object('no', y.no, 'ad', p.ad, 'alanlar', y.alanlar) order by y.no)
    from public.juri_yetki y join public.juri_profil p on p.no = y.no where not y.gozlemci), '[]'::jsonb),
  'takimlar', coalesce((select jsonb_agg(t.no order by t.no) from public.takimlar t where not t.tanitim), '[]'::jsonb),
  'puanlar', coalesce((select jsonb_agg(jsonb_build_array(y.no, k.takim_no, k.kategori, k.kriter, k.puan) order by k.takim_no, k.kategori, k.kriter, y.no)
    from public.juri_kriter_puan k join public.juri_yetki y on y.kullanici_id = k.juri_id join public.takimlar t on t.no = k.takim_no
    where k.puan is not null and not t.tanitim), '[]'::jsonb)) end $$;
revoke all on function public.juri_puan_tablosu() from public, anon;
grant execute on function public.juri_puan_tablosu() to authenticated;
