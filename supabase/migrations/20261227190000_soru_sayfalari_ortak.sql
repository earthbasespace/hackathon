-- Soru sayfaları (SSS, Jüri soruları) bütün jürilere ve takımlara açık.
-- Kapalı kovada yeni bölüm: ortak/… → jüri hesapları (misafir değil) ve girişi açık takımlar okur. Yalnızca okuma kuralı genişler; veri değişmez.
alter policy kapali_oku on storage.objects using (
  bucket_id = 'kapali'
  and ((name like 'uc/%' and (select ozel.icerik_tam()))
    or (name like 'juri/%' and (select ozel.juri_mi()) and not (select ozel.misafir_mi()))
    or (name like 'ortak/%' and not (select ozel.misafir_mi()) and ((select ozel.juri_mi()) or (select ozel.takimim()) is not null))
    or (name = 'juri/data/fazlar-kisa.json' and (select ozel.takimim()) is not null))
  and coalesce((select storage.operation()), '') not like '%list%');
