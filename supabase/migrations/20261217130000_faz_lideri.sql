-- Üye künyesi: faz numarası (0–7) ve faz lideri işareti.
-- Takım penceresinde "Proje ekibi" faz sırasına göre gruplanır; her fazda en çok 1 faz lideri olur.
-- RLS değişmez (uye_profil politikaları: 20261217120000_takim_profil.sql).

alter table public.uye_profil
  add column if not exists faz_lideri boolean not null default false;

-- Eski serbest metin faz değerleri: yalnızca 0–7 arası tek rakam kalır, diğerleri boşaltılır.
update public.uye_profil set faz = null where faz is not null and faz !~ '^[0-7]$';

alter table public.uye_profil drop constraint if exists uye_profil_faz_kontrol;
alter table public.uye_profil add constraint uye_profil_faz_kontrol check (faz is null or faz ~ '^[0-7]$');

alter table public.uye_profil drop constraint if exists uye_profil_lider_faz;
alter table public.uye_profil add constraint uye_profil_lider_faz check (not faz_lideri or faz is not null);

create unique index if not exists uye_profil_faz_lideri_tek
  on public.uye_profil (takim_no, faz) where faz_lideri;
