-- 1) Gönderen hesap kendi geri bildirimlerini görür, düzenler ve siler (takımın tek hesabını birçok kişi kullanır:
--    takımdaki herkes takımın gönderdiklerini görür). Okuma yetkili hesap yine hepsini görür.
alter table public.geri_bildirim add column duzenlendi timestamptz;
create policy geri_kendi_oku on public.geri_bildirim for select to authenticated using (kullanici_id = (select auth.uid()));
create policy geri_kendi_duzenle on public.geri_bildirim for update to authenticated
  using (kullanici_id = (select auth.uid())) with check (kullanici_id = (select auth.uid()));
create policy geri_kendi_sil on public.geri_bildirim for delete to authenticated using (kullanici_id = (select auth.uid()));
grant update (mesaj, ad, secilen_takim) on public.geri_bildirim to authenticated;
grant delete on public.geri_bildirim to authenticated;

create function ozel.geri_duzenlendi() returns trigger language plpgsql set search_path = '' as $$
begin new.duzenlendi := now(); return new; end $$;
revoke all on function ozel.geri_duzenlendi() from public;
create trigger geri_duzenlendi before update on public.geri_bildirim for each row execute function ozel.geri_duzenlendi();
-- Düzenlemede de ad seçilen takımın listesinde olmalı.
create trigger geri_ad_denetle_duzenle before update of ad, secilen_takim on public.geri_bildirim for each row execute function ozel.geri_ad_denetle();

-- 2) Üst çubukta hesabın adı: boşsa rol ve takımdan yazılır. Değeri yalnızca service_role koyar.
alter table public.profiller add column gorunen_ad text check (char_length(gorunen_ad) <= 60);
