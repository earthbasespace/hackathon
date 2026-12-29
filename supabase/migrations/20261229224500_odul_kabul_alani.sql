-- Takımların dördüncü yüklemesi: ödül kabul sunumu ('kabul'). Showreel, gameplay ve sunumu sırasıyla içerir. Mevcut kayıtlara dokunmaz.
create or replace function ozel.odul_alani(p_sahip text, p_alan text) returns boolean language sql immutable set search_path to '' as $$
  select coalesce(case when p_sahip like 'takim-%' then p_alan in ('kabul', 'showreel', 'gameplay', 'sunum') when p_sahip like 'juri-%' then p_alan = 'takdim' end, false) $$;
