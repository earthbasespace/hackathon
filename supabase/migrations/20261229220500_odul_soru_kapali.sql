-- Ödül kipindeki hesaplara (takımlar, öteki jüriler) soru sayfalarının verisi dönmez; kayıtlar durur. Tam yetkili hesaplarda değişiklik yok.
do $do$
declare f text; d text; y text;
begin
  foreach f in array array['juri_sorulari:from public.juri_soru s cross join ben', 'sss_sorular:left join public.takimlar t on t.no = s.takim_no', 'sss_cevaplar:from public.soru s'] loop
    d := pg_get_functiondef(('public.' || split_part(f, ':', 1))::regproc);
    y := replace(d, split_part(f, ':', 2), split_part(f, ':', 2) || ' join (select 1 where not ozel.odul_sinirli()) izin on true');
    if y = d then raise exception 'degismedi: %', f; end if;
    execute y;
  end loop;
end $do$;
