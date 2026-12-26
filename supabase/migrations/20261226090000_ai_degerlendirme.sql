-- AI değerlendirme: 12 numaralı jüri (ai_degerlendirici) bütün takımlara AI puanı ve yorumu yazar; öteki jüriler yalnızca okur, takımlar görmez.
-- Puanlar hiçbir toplama girmez. Kriter 0 ('genel') = takımın bütünü için yorum. Tablo bu migration'dan önce boştu.
alter table public.juri_yetki add column ai_degerlendirici boolean not null default false;
update public.juri_yetki set ai_degerlendirici = true where no = 12;

create or replace function ozel.ai_degerlendirici_mi() returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.juri_yetki y join public.profiller p using (kullanici_id)
  where y.kullanici_id = (select auth.uid()) and p.rol = 'juri' and not p.misafir and y.ai_degerlendirici) $$;
revoke all on function ozel.ai_degerlendirici_mi() from public;
grant execute on function ozel.ai_degerlendirici_mi() to authenticated;

alter table public.juri_ai_oneri alter column puan drop not null;   -- yalnızca yorum yazılabilir, puan geri alınabilir
alter table public.juri_ai_oneri drop constraint juri_ai_oneri_kategori_check, drop constraint juri_ai_oneri_kriter_check;
alter table public.juri_ai_oneri add constraint juri_ai_oneri_araligi check (
  (kategori = 'genel' and kriter = 0 and puan is null) or (kriter >= 1 and kriter <= case kategori
    when 'A' then 10 when 'B' then 6 when 'C' then 3 when 'D' then 7 when 'E' then 4 when 'F' then 10 else 0 end));
alter table public.juri_ai_oneri add constraint juri_ai_oneri_uzunluk check (
  char_length(coalesce(gerekce, '')) <= 4000 and char_length(coalesce(arti, '')) <= 2000 and char_length(coalesce(eksi, '')) <= 2000);

create or replace function ozel.ai_oneri_zaman() returns trigger language plpgsql set search_path to ''
as $$ begin new.guncelleme := now(); return new; end $$;
create trigger ai_oneri_zaman before insert or update on public.juri_ai_oneri for each row execute function ozel.ai_oneri_zaman();

grant insert, update on public.juri_ai_oneri to authenticated;
create policy ai_oneri_ekle on public.juri_ai_oneri for insert to authenticated with check ((select ozel.ai_degerlendirici_mi()));
create policy ai_oneri_duzenle on public.juri_ai_oneri for update to authenticated using ((select ozel.ai_degerlendirici_mi())) with check ((select ozel.ai_degerlendirici_mi()));
