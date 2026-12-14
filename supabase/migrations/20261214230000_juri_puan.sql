-- Jüri puanlama taslağı: takım × rol × jüri üyesi için 1–10 puan.
-- Yalnızca jüri profili okur ve yazar; takım hesapları ve girişsiz ziyaretçi hiçbir satırı göremez.
-- Ölçütler ve ağırlıklar jüriyle netleşecek; bu tablo yalnızca taslaktır.
create table public.juri_puan (
  takim_no smallint not null check (takim_no between 1 and 11),
  rol text not null check (rol in ('DR', 'YL', 'L', 'K12')),
  juri_uyesi text not null check (char_length(juri_uyesi) between 1 and 80),
  puan smallint not null check (puan between 1 and 10),
  guncelleme timestamptz not null default now(),
  unique (takim_no, rol, juri_uyesi)
);
alter table public.juri_puan enable row level security;

create function ozel.juri_puan_zaman() returns trigger language plpgsql set search_path = '' as $$
begin new.guncelleme := now(); return new; end $$;
create trigger juri_puan_zaman before insert or update on public.juri_puan
  for each row execute function ozel.juri_puan_zaman();

revoke all on public.juri_puan from anon, authenticated;
grant select, insert, update, delete on public.juri_puan to authenticated;

create policy juri_puan_oku on public.juri_puan for select to authenticated using ((select ozel.juri_mi()));
create policy juri_puan_ekle on public.juri_puan for insert to authenticated with check ((select ozel.juri_mi()));
create policy juri_puan_duzenle on public.juri_puan for update to authenticated
  using ((select ozel.juri_mi())) with check ((select ozel.juri_mi()));
create policy juri_puan_sil on public.juri_puan for delete to authenticated using ((select ozel.juri_mi()));
