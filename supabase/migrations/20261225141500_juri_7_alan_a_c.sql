-- 7 numaralı jüri üyesi A ve B yerine A ve C puanlar. Girilmiş puanı yoktu; hiçbir puan satırına dokunulmaz.
update public.juri_yetki set alanlar = array['A', 'C'] where no = 7 and alanlar = array['A', 'B'];
