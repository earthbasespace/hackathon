-- Misafir hesabı (kurumlar siteyi incelesin diye): jüri sekmesinden girer, jürinin gördüğü sayfaları görür,
-- ama hiçbir şey yazamaz; jüri puanlarını ve onay kayıtlarını da görmez. Üst çubukta "Misafir" yazar.
alter table public.profiller add column if not exists misafir boolean not null default false;
alter table public.profiller add constraint profiller_misafir_juri check (not misafir or rol = 'juri');

create or replace function ozel.misafir_mi() returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.profiller where kullanici_id = (select auth.uid()) and misafir) $$;
revoke all on function ozel.misafir_mi() from public;
grant execute on function ozel.misafir_mi() to authenticated, anon;

-- Kısıtlayıcı kurallar: öbür kurallarla VE'lenir; misafirde yazma ve gizli okuma kapanır.
do $$
declare t text; k text;
begin
  foreach t in array array['juri_puan', 'soru', 'geri_bildirim', 'onay_kayit', 'faz_bitis', 'takim_faz', 'teslim_baglanti'] loop
    foreach k in array array['insert', 'update', 'delete'] loop
      execute format('drop policy if exists misafir_yazamaz_%2$s on public.%1$I', t, k);
      if k = 'insert' then
        execute format('create policy misafir_yazamaz_%2$s on public.%1$I as restrictive for insert to authenticated with check (not (select ozel.misafir_mi()))', t, k);
      else
        execute format('create policy misafir_yazamaz_%2$s on public.%1$I as restrictive for %2$s to authenticated using (not (select ozel.misafir_mi()))', t, k);
      end if;
    end loop;
  end loop;
  foreach t in array array['juri_puan', 'onay_kayit'] loop
    execute format('drop policy if exists misafir_okuyamaz on public.%1$I', t);
    execute format('create policy misafir_okuyamaz on public.%1$I as restrictive for select to authenticated using (not (select ozel.misafir_mi()))', t);
  end loop;
end $$;
