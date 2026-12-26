-- 4 numaralı jüri yalnızca A ve D puanlar; E ve F alanı kaldırıldı (bu alanlarda girilmiş puan ya da not yoktu).
update public.juri_yetki set alanlar = array['A', 'D'], ai_adina = '{}' where no = 4;
