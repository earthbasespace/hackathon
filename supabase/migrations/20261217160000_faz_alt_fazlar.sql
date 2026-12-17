-- 17 Aralık: faz sırası mantığı. Bir faz bitti diye işaretlenince ondan önceki işaretsiz fazlar da aynı zaman,
-- aynı kişi ve aynı "elle" bilgisiyle işaretlenir. Bir fazın işareti kaldırılınca ondan sonraki fazların işaretleri de kalkar.
-- Zaten işaretli olan önceki fazların zamanı değişmez. RLS politikalarına dokunulmaz.
create function ozel.faz_sirala()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return null; end if;   -- zincirleme eklemelerde yeniden çalışmaz
  if tg_op = 'INSERT' then
    insert into public.faz_bitis (takim_no, faz, bitis, elle, kim)
      select new.takim_no, g::smallint, new.bitis, new.elle, new.kim
      from generate_series(0, new.faz - 1) g
      where not exists (select 1 from public.faz_bitis b where b.takim_no = new.takim_no and b.faz = g)
      on conflict do nothing;
  else
    delete from public.faz_bitis b where b.takim_no = old.takim_no and b.faz > old.faz;
  end if;
  return null;
end $$;
revoke all on function ozel.faz_sirala() from public;
create trigger faz_sirala after insert or delete on public.faz_bitis
  for each row execute function ozel.faz_sirala();
