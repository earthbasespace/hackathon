-- Takım sayfaları girişsiz de açılır: anon, özel kovadaki yalnızca 12 sayfa görüntüsünü okuyabilir (imzalı bağlantı alır).
-- Kova özel kalır (public = false). Tablolara ve başka kovalara yetki vermez.
-- Geri almak (sayfalar yeniden yalnızca girişliye açılır):
--   drop policy takim_sayfalari_girissiz_oku on storage.objects;
create policy takim_sayfalari_girissiz_oku on storage.objects for select to anon
  using (bucket_id = 'takim-sayfalari' and name ~ '^sayfa-(0[1-9]|1[0-2])\.jpg$');
