-- Takım sunumunun ayrı yüklenen bölümleri: izin verilen alan listesi genişler, her takıma boş satır eklenir. Var olan satırlara dokunulmaz.
alter table public.teslim_ek drop constraint teslim_ek_alan_check,
  add constraint teslim_ek_alan_check check (alan in ('showreel', 'pitch', 'kurallar', 'konsept', 'rapor', 'proje', 'dr', 'yl', 'fazsunum', 'kazanim', 'katki'));
insert into public.teslim_ek (takim_no, alan, url)
  select t.no, a, '' from public.takimlar t cross join unnest(array['proje', 'dr', 'yl', 'fazsunum', 'kazanim', 'katki']) a
  on conflict (takim_no, alan) do nothing;
