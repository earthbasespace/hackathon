-- Gözlemci: jüri sayfalarının hepsini görür, puan ve takım kilidi yazamaz (kısıtlayıcı politika; öteki jürileri etkilemez).
alter table public.juri_yetki add column gozlemci boolean not null default false;
create or replace function ozel.gozlemci_mi() returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.juri_yetki where kullanici_id = (select auth.uid()) and gozlemci) $$;
revoke all on function ozel.gozlemci_mi() from public;
grant execute on function ozel.gozlemci_mi() to authenticated;
create policy gozlemci_ekleyemez on public.juri_kriter_puan as restrictive for insert to authenticated with check (not (select ozel.gozlemci_mi()));
create policy gozlemci_duzenleyemez on public.juri_kriter_puan as restrictive for update to authenticated using (not (select ozel.gozlemci_mi()));
create policy gozlemci_ekleyemez on public.juri_takim_kilit as restrictive for insert to authenticated with check (not (select ozel.gozlemci_mi()));
create policy gozlemci_duzenleyemez on public.juri_takim_kilit as restrictive for update to authenticated using (not (select ozel.gozlemci_mi()));
