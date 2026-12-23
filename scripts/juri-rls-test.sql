-- Jüri puanlama izinleri: gerçek hesap kimlikleriyle, geri alınan işlem içinde. Hiçbir şey yazılmaz: sonunda bilerek hata verir ve her şey geri alınır.
-- Beklenen ileti: "GERI ALINDI, hepsi gecti". Supabase SQL Editor'da çalıştır.
do $$
declare ab uuid; ac uuid; ms uuid; n int;
begin
  select kullanici_id into ab from public.juri_yetki where 'B' = any(alanlar) order by no limit 1;
  select kullanici_id into ac from public.juri_yetki where 'C' = any(alanlar) order by no limit 1;
  select kullanici_id into ms from public.profiller where misafir limit 1;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', ab, 'role', 'authenticated')::text, true);
  insert into public.juri_kriter_puan(takim_no, kategori, kriter, puan) values (3, 'B', 6, 5)
    on conflict (juri_id, takim_no, kategori, kriter) do update set puan = 5;
  begin
    insert into public.juri_kriter_puan(takim_no, kategori, kriter, puan) values (3, 'C', 1, 5);
    raise exception 'KALDI: atanmadığı kategoriye yazdı';
  exception when insufficient_privilege then null; end;
  select count(*) into n from public.juri_puan;
  if n > 0 then raise exception 'KALDI: kişisel jüri eski tabloyu görüyor'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ac, 'role', 'authenticated')::text, true);
  select count(*) into n from public.juri_kriter_puan where juri_id <> ac;
  if n > 0 then raise exception 'KALDI: başka jürinin puanı görünüyor'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ms, 'role', 'authenticated')::text, true);
  select count(*) into n from public.juri_toplam();
  if n > 0 then raise exception 'KALDI: misafir jüri toplamını görüyor'; end if;
  raise exception 'GERI ALINDI, hepsi gecti';
end $$;
