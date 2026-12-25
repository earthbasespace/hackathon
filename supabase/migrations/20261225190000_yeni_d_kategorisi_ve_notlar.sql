-- Yeni D kategorisi: Üretken yapay zekâ kullanımı (D1–D7, jüri puanlar). Eski D (Misyon performansı) E, eski E (Faz performansı) F olur.
-- Eski D ve E'ye girilmiş puan yoktu; yine de varsa satırlar yeni harfine taşınır, hiçbir satır silinmez.
alter table public.juri_kriter_puan drop constraint juri_kriter_araligi;
update public.juri_kriter_puan set kategori = 'F' where kategori = 'E';
update public.juri_kriter_puan set kategori = 'E' where kategori = 'D';
alter table public.juri_kriter_puan add constraint juri_kriter_araligi check (kriter >= 1 and kriter <=
  case kategori when 'A' then 10 when 'B' then 6 when 'C' then 3 when 'D' then 7 when 'E' then 4 when 'F' then 10 else 0 end);

alter table public.juri_ai_oneri drop constraint juri_ai_oneri_kategori_check;
update public.juri_ai_oneri set kategori = 'F' where kategori = 'E';
update public.juri_ai_oneri set kategori = 'E' where kategori = 'D';
alter table public.juri_ai_oneri add constraint juri_ai_oneri_kategori_check check (kategori in ('A', 'B', 'C', 'D', 'E', 'F'));

-- Yetkiler: EARTH BASE AI adına girilen D, E alanları E, F olur; D'yi 3, 4 ve 12 numaralı jüriler puanlar.
alter table public.juri_yetki drop constraint juri_yetki_alanlar_check;
update public.juri_yetki set alanlar = array['A', 'D', 'E', 'F'], ai_adina = array['E', 'F'] where no = 4 and alanlar = array['A', 'D', 'E'];
update public.juri_yetki set alanlar = array['A', 'D'] where no = 12 and alanlar = array['A'];
update public.juri_yetki set alanlar = array['A', 'D'] where no = 3 and alanlar = array['A', 'B'];   -- B'de girilmiş puanı yoktu
alter table public.juri_yetki add constraint juri_yetki_alanlar_check check (alanlar <@ array['A', 'B', 'C', 'D', 'E', 'F'] and cardinality(alanlar) > 0);

-- Toplamlar: yeni sütun f
drop function public.juri_toplam();
create function public.juri_toplam()
returns table (takim_no integer, a numeric, b numeric, c numeric, d numeric, e numeric, f numeric)
language sql stable security definer set search_path to ''
as $$
  with ort as (
    select k.takim_no, k.kategori, avg(k.puan) as o from public.juri_kriter_puan k where k.puan is not null
    group by k.takim_no, k.kategori, k.kriter)
  select t.no,
    round(sum(o.o) filter (where o.kategori = 'A'), 2), round(sum(o.o) filter (where o.kategori = 'B'), 2),
    round(sum(o.o) filter (where o.kategori = 'C'), 2), round(sum(o.o) filter (where o.kategori = 'D'), 2),
    round(sum(o.o) filter (where o.kategori = 'E'), 2), round(sum(o.o) filter (where o.kategori = 'F'), 2)
  from public.takimlar t left join ort o on o.takim_no = t.no
  where not t.tanitim and (select ozel.juri_mi()) and not (select ozel.misafir_mi())
  group by t.no order by t.no
$$;
revoke all on function public.juri_toplam() from public, anon;
grant execute on function public.juri_toplam() to authenticated;

-- Jüri notu: her kriter için bir not, takım için bir genel not (kategori 'genel', kriter 0). Yalnızca yazan jüri okur; silme yok, boş metin yazılır.
create table public.juri_not (
  juri_id uuid not null default auth.uid() references auth.users(id),
  takim_no integer not null references public.takimlar(no) check (takim_no between 1 and 11),
  kategori text not null,
  kriter smallint not null,
  metin text not null default '' check (char_length(metin) <= 4000),
  guncelleme timestamptz not null default now(),
  primary key (juri_id, takim_no, kategori, kriter),
  constraint juri_not_araligi check ((kategori = 'genel' and kriter = 0) or (kriter >= 1 and kriter <=
    case kategori when 'A' then 10 when 'B' then 6 when 'C' then 3 when 'D' then 7 when 'E' then 4 when 'F' then 10 else 0 end))
);
create index juri_not_takim on public.juri_not (takim_no);
alter table public.juri_not enable row level security;
revoke all on public.juri_not from anon, authenticated;
grant select, insert, update on public.juri_not to authenticated;
grant all on public.juri_not to service_role;
create policy juri_not_oku on public.juri_not for select to authenticated using (juri_id = (select auth.uid()));
create policy juri_not_ekle on public.juri_not for insert to authenticated
  with check (juri_id = (select auth.uid()) and (select ozel.juri_nom()) is not null and not (select ozel.misafir_mi())
    and (kategori = 'genel' or ozel.juri_alanim(kategori)));
create policy juri_not_duzenle on public.juri_not for update to authenticated
  using (juri_id = (select auth.uid()) and not (select ozel.misafir_mi()))
  with check (juri_id = (select auth.uid()) and (kategori = 'genel' or ozel.juri_alanim(kategori)));
create trigger juri_not_zaman before insert or update on public.juri_not for each row execute function ozel.kriter_puan_damgala();

-- Takımdan ayrılan üye listeden çıkarılırken kaydı buraya taşınır (siteye kapalı şema; geri alınabilir).
create table ozel.uyeler_ayrilan (
  takim_no integer not null, ad text not null, unvan text, ayrildi timestamptz not null default now()
);
revoke all on ozel.uyeler_ayrilan from public, anon, authenticated;
