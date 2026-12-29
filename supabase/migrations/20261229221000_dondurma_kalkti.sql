-- Dondurma kalkar: takımlar, jüriler ve gözlemci yeniden girer. Ortak jüri hesabı ile misafir donuk kalır.
update auth.users u set banned_until = null
from public.profiller p
where p.kullanici_id = u.id and not p.misafir
  and (p.rol = 'takim' or exists (select 1 from public.juri_yetki y where y.kullanici_id = u.id));
