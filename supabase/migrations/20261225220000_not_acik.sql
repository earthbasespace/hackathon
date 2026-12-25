-- Jüri notu: yazan isterse diğer jürilere açar. Var olan ve yeni notlar gizli başlar; hiçbir satır değişmez.
alter table public.juri_not add column acik boolean not null default false;

-- Diğer jürilerin açtığı notlar: adla birlikte. Tablonun kendisi hâlâ yalnızca yazana açıktır; takım, misafir ve ortak hesap boş liste alır.
create function public.juri_acik_notlar()
returns table (takim_no integer, kategori text, kriter smallint, ad text, metin text)
language sql stable security definer set search_path to ''
as $$
  select n.takim_no, n.kategori, n.kriter, p.ad, n.metin
  from public.juri_not n join public.juri_yetki y on y.kullanici_id = n.juri_id join public.juri_profil p on p.no = y.no
  where n.acik and btrim(n.metin) <> '' and n.juri_id <> (select auth.uid())
    and (select ozel.juri_mi()) and (select ozel.juri_nom()) is not null and not (select ozel.misafir_mi())
  order by n.takim_no, n.kategori, n.kriter, y.no
$$;
revoke all on function public.juri_acik_notlar() from public, anon;
grant execute on function public.juri_acik_notlar() to authenticated;
