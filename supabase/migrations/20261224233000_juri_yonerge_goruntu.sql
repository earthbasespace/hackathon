-- Jüri yönergesi PDF yerine sayfa görüntüsü olarak açılır: kova webp kabul eder, PDF'in kendisi hesaplara kapanır.
update storage.buckets set allowed_mime_types = array['application/pdf', 'video/mp4', 'image/webp'] where id = 'juri-yonerge';
alter policy juri_yonerge_oku on storage.objects
  using (bucket_id = 'juri-yonerge' and name not like '%.pdf' and (select ozel.juri_mi()) and coalesce((select storage.operation()), '') not like '%list%');
