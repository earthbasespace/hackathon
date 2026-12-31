-- Takımlar sayfası herkese açık: takım adı, logo, proje bilgisi, ekran görüntüleri ve üye sayıları. Üye adı, üye ve takım fotoğrafı,
-- adların yazdığı takım sayfası görüntüleri ve sıralama kapalı kalır. Hiçbir kayıt değişmez.
-- KAPATMAK: ozel.takim_vitrin_acik() → false.
create or replace function ozel.takim_vitrin_acik() returns boolean language sql immutable set search_path to '' as $$ select true $$;
revoke all on function ozel.takim_vitrin_acik() from public;
grant execute on function ozel.takim_vitrin_acik() to anon, authenticated;

create or replace function public.takim_kart_genel() returns table(takim_no integer, ad text, aciklama text, proje_adi text, logo text, foto text)
language sql stable security definer set search_path to '' as $$
  select t.no, p.ad, p.mini_aciklama, p.proje_adi, p.logo,
    case when (select ozel.uye_mi()) or t.no = (select ozel.takimim()) then p.foto end
  from public.takimlar t left join public.takim_profil p on p.takim_no = t.no
  where t.no = (select ozel.takimim()) or ((ozel.takim_vitrin_acik() or (select ozel.uye_mi())) and not t.tanitim)
  order by t.no
$$;
do $do$
declare f text; d text; y text;
begin
  foreach f in array array['takim_profil_genel', 'takim_proje_genel'] loop
    d := pg_get_functiondef(('public.' || f)::regproc);
    y := replace(d, '((select ozel.uye_mi()) and not t.tanitim)', '((ozel.takim_vitrin_acik() or (select ozel.uye_mi())) and not t.tanitim)');
    if y = d then raise exception 'degismedi: %', f; end if;
    execute y;
  end loop;
end $do$;
grant execute on function public.takim_kart_genel(), public.takim_profil_genel(), public.takim_proje_genel() to anon;

-- Kovalar özel kalır; yalnızca kayıtlı takım logosu ve ekran görüntüsü imzalı bağlantıyla açılır.
alter policy takim_logo_oku on storage.objects to anon, authenticated
  using (bucket_id = 'profil-foto' and name like 'takim-%/logo-%' and ozel.takim_vitrin_acik() and ozel.takim_logosu_mi(name));
alter policy takim_ekran_dosya_oku on storage.objects to anon, authenticated
  using (bucket_id = 'takim-ekran' and ozel.takim_vitrin_acik() and ozel.ekran_acik(name));
