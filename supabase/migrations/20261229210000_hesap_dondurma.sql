-- Tam yetkili dört jüri (2, 4, 5, 12) dışındaki hesaplar donduruldu: şifreyle giriş ve oturum yenileme durur.
-- Hiçbir şifre, puan, teslim ya da profil değişmez, hiçbir hesap silinmez.
-- BİR HESABI AÇMAK: update auth.users set banned_until = null where id = (select kullanici_id from public.juri_yetki where no = …);
-- TAKIMLARI AÇMAK: takım hesaplarında banned_until = null, ozel.takim_revize_acik() → true, giris-ayar.js → takimGirisi: true.
create or replace function ozel.takim_revize_acik() returns boolean language sql immutable set search_path to '' as $$ select false $$;

update auth.users u set banned_until = '2100-01-01 00:00:00+00'
from public.profiller p
where p.kullanici_id = u.id and not p.geri_okur
  and not exists (select 1 from public.juri_yetki y where y.kullanici_id = u.id and y.no in (2, 4, 5, 12));

do $$ begin
  if (select count(*) from auth.users u join public.juri_yetki y on y.kullanici_id = u.id where y.no in (2, 4, 5, 12) and u.banned_until is null) <> 4
    then raise exception 'dort juri acik degil'; end if;
end $$;
