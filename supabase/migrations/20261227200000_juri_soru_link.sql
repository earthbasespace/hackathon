-- Jüri soruları ve cevapları: görselin yanında en çok 5 link (https). Yeni sütunlar boş dizi ile başlar; eski kayıtlar değişmez.
-- Fonksiyonlara p_baglanti eklenir (varsayılan null = linklere dokunma), böylece önbellekteki eski sayfa da çalışır.
create or replace function ozel.baglanti_uygun(l text[]) returns boolean language sql immutable set search_path to '' as $$
  select coalesce(cardinality(l), 0) <= 5 and not exists (select 1 from unnest(l) b where b is null or b !~ '^https://[^\s<>"]+$' or char_length(b) > 500) $$;
revoke all on function ozel.baglanti_uygun(text[]) from public;
grant execute on function ozel.baglanti_uygun(text[]) to authenticated;
alter table public.juri_soru add column if not exists baglanti text[] not null default '{}' check (cardinality(baglanti) <= 5);
alter table public.juri_soru_cevap add column if not exists baglanti text[] not null default '{}' check (cardinality(baglanti) <= 5);

do $do$
declare d text; y text;
begin
  -- soru kaydet
  d := pg_get_functiondef('public.juri_soru_kaydet(bigint, integer[], text, boolean, boolean, text, text[])'::regprocedure);
  y := replace(d, 'p_gorsel text[])', 'p_gorsel text[], p_baglanti text[] default null)');
  y := replace(y, '  if not coalesce(p_heyet, false) then', E'  if not ozel.baglanti_uygun(p_baglanti) then raise exception ''baglanti'' using errcode = ''P0001''; end if;\n  if not coalesce(p_heyet, false) then');
  y := replace(y, 'acik, soru, gorsel)', 'acik, soru, gorsel, baglanti)');
  y := replace(y, E'coalesce(p_gorsel, ''{}'')) returning', E'coalesce(p_gorsel, ''{}''), coalesce(p_baglanti, ''{}'')) returning');
  y := replace(y, E'gorsel = coalesce(p_gorsel, ''{}''), duzenlendi', E'gorsel = coalesce(p_gorsel, ''{}''), baglanti = coalesce(p_baglanti, baglanti), duzenlendi');
  if (length(y) - length(replace(y, 'baglanti', ''))) / 8 <> 9 then raise exception 'kaydet: %', y; end if;
  drop function public.juri_soru_kaydet(bigint, integer[], text, boolean, boolean, text, text[]);
  execute y;
  -- cevapla
  d := pg_get_functiondef('public.juri_soru_cevapla(bigint, text, text, text[])'::regprocedure);
  y := replace(d, 'p_gorsel text[])', 'p_gorsel text[], p_baglanti text[] default null)');
  y := replace(y, '  insert into public.juri_soru_cevap (soru_id, takim_no, ad, cevap, gorsel)', E'  if not ozel.baglanti_uygun(p_baglanti) then raise exception ''baglanti'' using errcode = ''P0001''; end if;\n  insert into public.juri_soru_cevap as e (soru_id, takim_no, ad, cevap, gorsel, baglanti)');
  y := replace(y, E'coalesce(p_gorsel, ''{}''))', E'coalesce(p_gorsel, ''{}''), coalesce(p_baglanti, ''{}''))');
  y := replace(y, 'gorsel = excluded.gorsel,', 'gorsel = excluded.gorsel, baglanti = coalesce(p_baglanti, e.baglanti),');
  if (length(y) - length(replace(y, 'baglanti', ''))) / 8 <> 9 then raise exception 'cevapla: %', y; end if;
  drop function public.juri_soru_cevapla(bigint, text, text, text[]);
  execute y;
  -- liste
  d := pg_get_functiondef('public.juri_sorulari()'::regprocedure);
  y := replace(d, 'cevaplar jsonb)', 'cevaplar jsonb, baglanti text[])');
  y := replace(y, E'''gorsel'', c.gorsel,', E'''gorsel'', c.gorsel, ''baglanti'', c.baglanti,');
  y := replace(y, E'''[]''::jsonb)', E'''[]''::jsonb), s.baglanti');
  if (length(y) - length(replace(y, 'baglanti', ''))) / 8 <> 4 then raise exception 'liste: %', y; end if;
  drop function public.juri_sorulari();
  execute y;
end $do$;
revoke all on function public.juri_soru_kaydet(bigint, integer[], text, boolean, boolean, text, text[], text[]) from public, anon;
revoke all on function public.juri_soru_cevapla(bigint, text, text, text[], text[]) from public, anon;
revoke all on function public.juri_sorulari() from public, anon;
grant execute on function public.juri_soru_kaydet(bigint, integer[], text, boolean, boolean, text, text[], text[]) to authenticated;
grant execute on function public.juri_soru_cevapla(bigint, text, text, text[], text[]) to authenticated;
grant execute on function public.juri_sorulari() to authenticated;
notify pgrst, 'reload schema';
