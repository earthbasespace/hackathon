-- Jüri yönergesi ve videosu: takımlar değil, yalnızca jüri okur.
alter policy juri_yonerge_oku on storage.objects
  using (bucket_id = 'juri-yonerge' and (select ozel.juri_mi()) and coalesce((select storage.operation()), '') not like '%list%');
