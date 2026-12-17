-- 17 Aralık: soruya isteğe bağlı ekran görüntüsü linki (görsel Drive'a yüklenir, paylaşım bağlantısı yapıştırılır).
-- Boş olabilir; doluysa https:// ile başlar ve en çok 500 karakterdir. Soru ile aynı görünürlükte döner (sss_sorular).
-- RLS politikalarına dokunulmaz; yalnızca yeni sütunun ekleme/düzenleme izni verilir.
alter table public.soru
  add column gorsel_link text constraint soru_gorsel_link_https check (gorsel_link is null or (gorsel_link ~ '^https://' and char_length(gorsel_link) <= 500));

grant insert (gorsel_link) on public.soru to authenticated;
grant update (gorsel_link) on public.soru to authenticated;

drop function public.sss_sorular();
create function public.sss_sorular()
returns table (id bigint, secilen_takim int, ad text, unvan text, konu text, kime text, soru text, zaman timestamptz, duzenlendi timestamptz,
  cevap text, cevaplayan text, cevap_zaman timestamptz, gorsel_link text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.secilen_takim,
    case when (select auth.uid()) is not null then s.ad end,
    case when (select auth.uid()) is not null then (select u.unvan from public.uyeler u where u.takim_no = s.secilen_takim and u.ad = s.ad limit 1) end,
    s.konu, s.kime, s.soru, s.zaman, s.duzenlendi, s.cevap, s.cevaplayan, s.cevap_zaman, s.gorsel_link
  from public.soru s
  left join public.takimlar t on t.no = s.takim_no
  where not coalesce(t.tanitim, false) or s.takim_no = (select ozel.takimim()) or (select ozel.juri_mi())
  order by s.zaman desc
  limit 2000
$$;
revoke all on function public.sss_sorular() from public;
grant execute on function public.sss_sorular() to anon, authenticated;
