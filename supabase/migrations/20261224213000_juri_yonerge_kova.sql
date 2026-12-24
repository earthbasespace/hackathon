-- Jüri yönergesi (PDF) ve jüri oryantasyon videosu: özel kova. Yalnızca girişli hesaplar okur; siteden yazılamaz, listelenemez.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('juri-yonerge', 'juri-yonerge', false, 20971520, array['application/pdf', 'video/mp4']);
create policy juri_yonerge_oku on storage.objects for select to authenticated
  using (bucket_id = 'juri-yonerge' and (select ozel.uye_mi()) and coalesce((select storage.operation()), '') not like '%list%');
