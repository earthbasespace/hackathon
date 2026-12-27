-- Takımlar revize için yeniden girer; yalnızca kendi teslim, profil ve şifre kayıtlarına erişir. Misafir ve öteki içerik kapalı kalır.
-- KAPATMAK: ozel.takim_revize_acik() içindeki true → false (istemci: giris-ayar.js → takimGirisi: false). Hiçbir kayıt değişmez.
create or replace function ozel.takim_revize_acik() returns boolean language sql immutable set search_path to '' as $$ select true $$;
revoke all on function ozel.takim_revize_acik() from public;
grant execute on function ozel.takim_revize_acik() to anon, authenticated;

create or replace function ozel.takimim() returns integer language sql stable security definer set search_path to '' as $$
  select takim_no from public.profiller where kullanici_id = (select auth.uid()) and rol = 'takim'
    and (ozel.takim_girisi_acik() or (ozel.takim_revize_acik() and not misafir)) $$;

-- Takım, üye_mi() kapalıyken de kendi satırlarını okur.
alter policy uye_oku on public.uyeler using ((select ozel.uye_mi()) or takim_no = (select ozel.takimim()));
alter policy takim_profil_oku on public.takim_profil using (takim_no = (select ozel.takimim()) or ((select ozel.uye_mi())
  and ((select ozel.juri_mi()) or not exists (select 1 from public.takimlar t where t.no = takim_profil.takim_no and t.tanitim))));
alter policy uye_profil_oku on public.uye_profil using (takim_no = (select ozel.takimim()) or ((select ozel.uye_mi())
  and ((select ozel.juri_mi()) or not exists (select 1 from public.takimlar t where t.no = uye_profil.takim_no and t.tanitim))));
alter policy profil_foto_oku on storage.objects using (bucket_id = 'profil-foto'
  and ((select ozel.uye_mi()) or (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim())));
-- Teslim sayfasının faz adları (yalnızca adlar) takıma da açık.
alter policy kapali_oku on storage.objects using (
  bucket_id = 'kapali'
  and ((name like 'uc/%' and (select ozel.icerik_tam()))
    or (name like 'juri/%' and (select ozel.juri_mi()) and not (select ozel.misafir_mi()))
    or (name = 'juri/data/fazlar-kisa.json' and (select ozel.takimim()) is not null))
  and coalesce((select storage.operation()), '') not like '%list%');

-- Öteki takımların kartı, durumu ve sıralaması takıma dönmez; jüride değişiklik yok.
create or replace function public.takim_kart_genel() returns table(takim_no integer, ad text, aciklama text, proje_adi text, logo text, foto text)
language sql stable security definer set search_path to '' as $$
  select t.no, p.ad, p.mini_aciklama, p.proje_adi, p.logo, p.foto
  from public.takimlar t left join public.takim_profil p on p.takim_no = t.no
  where t.no = (select ozel.takimim()) or ((select ozel.uye_mi()) and not t.tanitim)
  order by t.no
$$;
do $do$
declare f text; d text; y text;
begin
  foreach f in array array['siralama', 'takim_profil_genel', 'takim_proje_genel'] loop
    d := pg_get_functiondef(('public.' || f)::regproc);
    y := replace(d, 'where not t.tanitim or t.no = (select ozel.takimim())', 'where t.no = (select ozel.takimim()) or ((select ozel.uye_mi()) and not t.tanitim)');
    if y = d then raise exception 'degismedi: %', f; end if;
    execute y;
  end loop;
end $do$;
