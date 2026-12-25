-- Jüri notu ikiye ayrılır: metin = özel not (yalnızca yazan), genel_metin = genel not (genel_acik ise diğer jüriler yazanın adıyla görür).
-- Var olan notlar özel kalır; daha önce "Diğer jüriler görsün" açılmış not genel nota taşınır. Hiçbir satır silinmez.
alter table public.juri_not
  add column genel_metin text not null default '' check (char_length(genel_metin) <= 4000),
  add column genel_acik boolean not null default true;
update public.juri_not set genel_metin = metin, metin = '' where acik and btrim(metin) <> '';

-- Kriter 0 = takım notu: 'genel' bütün takım için, A–H o kategori için.
alter table public.juri_not drop constraint juri_not_araligi;
alter table public.juri_not add constraint juri_not_araligi check (
  (kriter = 0 and kategori in ('genel', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H')) or (kriter >= 1 and kriter <=
    case kategori when 'A' then 10 when 'B' then 6 when 'C' then 3 when 'D' then 7 when 'E' then 4 when 'F' then 10 else 0 end));

-- G ve H hesaplanır, her jüri görür: takım notunu da her jüri yazabilir.
alter policy juri_not_ekle on public.juri_not
  with check (juri_id = (select auth.uid()) and (select ozel.juri_nom()) is not null and not (select ozel.misafir_mi())
    and (kategori in ('genel', 'G', 'H') or ozel.juri_alanim(kategori)));
alter policy juri_not_duzenle on public.juri_not
  using (juri_id = (select auth.uid()) and not (select ozel.misafir_mi()))
  with check (juri_id = (select auth.uid()) and (kategori in ('genel', 'G', 'H') or ozel.juri_alanim(kategori)));

create or replace function public.juri_acik_notlar()
returns table (takim_no integer, kategori text, kriter smallint, ad text, metin text)
language sql stable security definer set search_path to ''
as $$
  select n.takim_no, n.kategori, n.kriter, p.ad, n.genel_metin
  from public.juri_not n join public.juri_yetki y on y.kullanici_id = n.juri_id join public.juri_profil p on p.no = y.no
  where n.genel_acik and btrim(n.genel_metin) <> '' and n.juri_id <> (select auth.uid())
    and (select ozel.juri_mi()) and (select ozel.juri_nom()) is not null and not (select ozel.misafir_mi())
  order by n.takim_no, n.kategori, n.kriter, y.no
$$;
