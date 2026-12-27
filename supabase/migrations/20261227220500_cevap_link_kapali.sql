-- Kilitliyken takım cevabına yeni link eklenemez; önceden eklenmiş linkler ve yazılı cevap etkilenmez.
create or replace function ozel.cevap_link_denetle() returns trigger language plpgsql security definer set search_path to ''
as $$ begin
  if ozel.takim_kilitliyim() and not (new.baglanti <@ (case when tg_op = 'UPDATE' then old.baglanti else '{}'::text[] end)) then
    raise exception 'takim-kilitli' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function ozel.cevap_link_denetle() from public;
create trigger a_cevap_link before insert or update on public.juri_soru_cevap for each row execute function ozel.cevap_link_denetle();
