-- Son teslim saati ikinci bir karara kadar kaldırıldı. Geri getirmek için 'infinity' yerine tarih yazılır: '2026-12-26 09:00:00+03'.
create or replace function ozel.takim_kilit_zamani() returns timestamptz language sql immutable set search_path to ''
as $$ select timestamptz 'infinity' $$;
