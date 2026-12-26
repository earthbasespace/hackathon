-- Son teslim 07.00'den 09.00'a alındı. Kilit, bu saat geçince kendiliğinden kapanır.
create or replace function ozel.takim_kilit_zamani() returns timestamptz language sql immutable set search_path to ''
as $$ select timestamptz '2026-12-26 09:00:00+03' $$;
