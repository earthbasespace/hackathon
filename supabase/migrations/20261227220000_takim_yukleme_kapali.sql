-- Takımların dosya ve link yüklemesi kapandı (organizatör isteği, 27 Aralık 2026 21.00). Giriş, görüntüleme ve jüri sorularına yazılı cevap açık.
-- Yeniden açmak: aşağıdaki zamanı 'infinity' yap. Kilit; teslim, faz, profil, ekran görüntüsü kayıtlarını ve bütün takım dosyalarını kapsar
-- (20261224180000_kilitler_oneri_logo.sql). Jüri hesaplarını etkilemez, hiçbir kaydı değiştirmez.
create or replace function ozel.takim_kilit_zamani() returns timestamptz language sql immutable set search_path to ''
as $$ select timestamptz '2026-12-27 21:00:00+03' $$;
