-- 17 Aralık (2): kendiliğinden işaretlenen fazlar. Takım bir fazı işaretleyince işaretsiz önceki fazlar aynı zamanla
-- doldurulur ve "otomatik" olarak işaretlenir. Fazlar sayfası bu fazlar için gerçek zamanı girmeyi önerir (isteğe bağlı).
-- Takım zamanı düzeltince ya da "zamanlar doğru" deyince işaret kalkar. Takım bir fazı otomatik yapamaz; yalnızca kaldırabilir.
alter table public.faz_bitis add column otomatik boolean not null default false;
grant update (otomatik) on public.faz_bitis to authenticated;

create or replace function ozel.faz_bitis_damgala()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.takim_no := ozel.takimim();
    if new.takim_no is null then raise exception 'yalniz-takim' using errcode = '42501'; end if;
    new.otomatik := pg_trigger_depth() > 1;   -- yalnızca faz_sirala'nın zincirleme eklemesi otomatiktir
  else
    new.takim_no := old.takim_no; new.faz := old.faz;
    if (select auth.uid()) is not null then
      new.otomatik := old.otomatik and new.otomatik;
      if new.bitis is distinct from old.bitis then new.otomatik := false; end if;
    end if;
  end if;
  new.kim := btrim(new.kim);
  if exists (select 1 from public.uyeler where takim_no = new.takim_no)
     and not exists (select 1 from public.uyeler where takim_no = new.takim_no and ad = new.kim) then
    raise exception 'ad-listede-yok' using errcode = 'P0001';
  end if;
  if not new.elle or new.bitis is null then
    new.elle := false;
    new.bitis := case when tg_op = 'UPDATE' and not old.elle then old.bitis else now() end;
  elsif new.bitis < timestamptz '2026-12-01 00:00+03' or new.bitis > now() + interval '2 minutes' then
    raise exception 'gecersiz-zaman' using errcode = '22007';
  end if;
  new.kayit := now();
  return new;
end $$;
