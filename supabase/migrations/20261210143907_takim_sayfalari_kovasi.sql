-- Takım listesi sayfaları: özel kova. Yalnızca profili olan kullanıcı okur; yükleme yalnızca yerel script (service key).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('takim-sayfalari', 'takim-sayfalari', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy takim_sayfalari_oku on storage.objects for select to authenticated
  using (bucket_id = 'takim-sayfalari' and (select ozel.uye_mi()));
