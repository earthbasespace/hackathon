-- 26 Aralık: jüri takımlara soru sorar (juri-sorulari.html).
-- Jüri bir, birkaç ya da bütün takımları seçer; kime sorduğunu (takımın tamamı, DR, YL, lisans, K12, faz sorumlusu) ve
-- herkese açık mı özel mi olduğunu belirler. Soru kendi adıyla ya da "Jüri heyeti" adıyla görünür. Her takım bir cevap verir, sonra düzeltebilir.
-- Özel soru: yalnızca sorulan takımlar ve jüri görür; bir takım öbür takımın özel cevabını görmez.
-- Tablolara doğrudan erişim yoktur; okuma ve yazma yalnızca aşağıdaki işlevlerle. Var olan hiçbir tabloya dokunulmaz.
create table public.juri_soru (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null references auth.users (id),
  soran text,                       -- boşsa "Jüri heyeti"
  takimlar int[] not null check (cardinality(takimlar) between 1 and 20),
  hedef text not null default 'takim' check (hedef ~ '^(takim|koordinator|lider|lisans|k12|faz-[0-7])$'),
  acik boolean not null default false,
  soru text not null check (char_length(btrim(soru)) between 1 and 2000 and char_length(soru) <= 2000),
  gorsel text[] not null default '{}' check (cardinality(gorsel) <= 3),
  zaman timestamptz not null default now(),
  duzenlendi timestamptz
);
create index juri_soru_kullanici on public.juri_soru (kullanici_id, zaman desc);
create index juri_soru_takimlar on public.juri_soru using gin (takimlar);

create table public.juri_soru_cevap (
  soru_id bigint not null references public.juri_soru (id),   -- cevabı olan soru silinemez
  takim_no int not null references public.takimlar (no),
  ad text not null check (char_length(btrim(ad)) between 2 and 80),
  cevap text not null check (char_length(btrim(cevap)) between 1 and 3000 and char_length(cevap) <= 3000),
  gorsel text[] not null default '{}' check (cardinality(gorsel) <= 3),
  zaman timestamptz not null default now(),
  duzenlendi timestamptz,
  primary key (soru_id, takim_no)
);
create index juri_soru_cevap_takim on public.juri_soru_cevap (takim_no);

alter table public.juri_soru enable row level security;
alter table public.juri_soru_cevap enable row level security;
revoke all on public.juri_soru, public.juri_soru_cevap from anon, authenticated;
grant all on public.juri_soru, public.juri_soru_cevap to service_role;

-- Yazabilen jüri: jüri hesabı, misafir değil.
create function ozel.juri_soran_mi() returns boolean language sql stable security definer set search_path = '' as $$
  select (select ozel.juri_mi()) and not (select ozel.misafir_mi())
$$;
-- Görsel yolları: jüri "juri/", takım "takim-N/" klasörüne; ad 16 haneli rastgele.
create function ozel.soru_gorsel_uygun(yollar text[], klasor text) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(cardinality(yollar), 0) <= 3 and not exists (select 1 from unnest(yollar) y where y is null or y !~ ('^' || klasor || '/[0-9a-f]{16}\.jpg$'))
$$;

create function public.juri_soru_kaydet(p_id bigint, p_takimlar int[], p_hedef text, p_heyet boolean, p_acik boolean, p_soru text, p_gorsel text[])
returns bigint language plpgsql security definer set search_path = '' as $$
declare k uuid := auth.uid(); l int[]; a text; r bigint;
begin
  if not ozel.juri_soran_mi() then raise exception 'yalniz-juri' using errcode = '42501'; end if;
  select array_agg(distinct x order by x) into l from unnest(p_takimlar) x where exists (select 1 from public.takimlar t where t.no = x);
  if l is null or cardinality(l) <> (select count(distinct x) from unnest(p_takimlar) x) then raise exception 'takim-yok' using errcode = 'P0001'; end if;
  if not ozel.soru_gorsel_uygun(p_gorsel, 'juri') then raise exception 'gorsel' using errcode = 'P0001'; end if;
  if not coalesce(p_heyet, false) then
    select coalesce(j.ad, p.gorunen_ad) into a from public.profiller p
      left join public.juri_yetki y on y.kullanici_id = p.kullanici_id left join public.juri_profil j on j.no = y.no where p.kullanici_id = k;
  end if;
  if p_id is null then
    perform pg_advisory_xact_lock(hashtext('juri_soru' || k::text));
    if (select count(*) from public.juri_soru s where s.kullanici_id = k and s.zaman > now() - interval '24 hours') >= 200 then
      raise exception 'gunluk-sinir' using errcode = 'P0001';
    end if;
    insert into public.juri_soru (kullanici_id, soran, takimlar, hedef, acik, soru, gorsel)
      values (k, a, l, coalesce(p_hedef, 'takim'), coalesce(p_acik, false), btrim(p_soru), coalesce(p_gorsel, '{}')) returning id into r;
  else
    perform 1 from public.juri_soru s where s.id = p_id and s.kullanici_id = k for update;
    if not found then raise exception 'yok' using errcode = '42501'; end if;
    if exists (select 1 from public.juri_soru_cevap c where c.soru_id = p_id) then raise exception 'cevaplandi' using errcode = '42501'; end if;
    update public.juri_soru set soran = a, takimlar = l, hedef = coalesce(p_hedef, 'takim'), acik = coalesce(p_acik, false), soru = btrim(p_soru),
      gorsel = coalesce(p_gorsel, '{}'), duzenlendi = now() where id = p_id returning id into r;
  end if;
  return r;
end $$;

-- Soran, cevap gelmemiş sorusunu geri alır.
create function public.juri_soru_sil(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not ozel.juri_soran_mi() then raise exception 'yalniz-juri' using errcode = '42501'; end if;
  perform 1 from public.juri_soru s where s.id = p_id and s.kullanici_id = auth.uid() for update;
  if not found then raise exception 'yok' using errcode = '42501'; end if;
  if exists (select 1 from public.juri_soru_cevap c where c.soru_id = p_id) then raise exception 'cevaplandi' using errcode = '42501'; end if;
  delete from public.juri_soru where id = p_id;
end $$;

create function public.juri_soru_cevapla(p_id bigint, p_ad text, p_cevap text, p_gorsel text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare n int := ozel.takimim();
begin
  if n is null or ozel.misafir_mi() then raise exception 'yalniz-takim' using errcode = '42501'; end if;
  perform 1 from public.juri_soru s where s.id = p_id and n = any (s.takimlar) for update;
  if not found then raise exception 'yok' using errcode = '42501'; end if;
  if not exists (select 1 from public.uyeler u where u.takim_no = n and u.ad = btrim(p_ad)) then raise exception 'ad-listede-yok' using errcode = 'P0001'; end if;
  if not ozel.soru_gorsel_uygun(p_gorsel, 'takim-' || n) then raise exception 'gorsel' using errcode = 'P0001'; end if;
  insert into public.juri_soru_cevap (soru_id, takim_no, ad, cevap, gorsel) values (p_id, n, btrim(p_ad), btrim(p_cevap), coalesce(p_gorsel, '{}'))
  on conflict (soru_id, takim_no) do update set ad = excluded.ad, cevap = excluded.cevap, gorsel = excluded.gorsel, duzenlendi = now();
end $$;

-- Liste: herkese açık sorular herkese; özel sorular sorulan takıma ve jüriye. Cevaplayanın adı yalnızca girişli hesaplara döner.
create function public.juri_sorulari()
returns table (id bigint, soran text, benim boolean, takimlar int[], hedef text, acik boolean, soru text, gorsel text[], zaman timestamptz, duzenlendi timestamptz, cevaplar jsonb)
language sql stable security definer set search_path = '' as $$
  with ben as (select auth.uid() k, ozel.takimim() t, ozel.juri_soran_mi() j)
  select s.id, s.soran, coalesce(s.kullanici_id = ben.k, false), s.takimlar, s.hedef, s.acik, s.soru, s.gorsel, s.zaman, s.duzenlendi,
    coalesce((select jsonb_agg(jsonb_build_object('takim_no', c.takim_no, 'ad', case when ben.k is not null then c.ad end, 'cevap', c.cevap, 'gorsel', c.gorsel,
        'zaman', c.zaman, 'duzenlendi', c.duzenlendi) order by c.takim_no)
      from public.juri_soru_cevap c join public.takimlar ct on ct.no = c.takim_no
      where c.soru_id = s.id and (ben.j or c.takim_no = ben.t or (s.acik and not ct.tanitim))), '[]'::jsonb)
  from public.juri_soru s cross join ben
  where ben.j or ben.t = any (s.takimlar)
    or (s.acik and exists (select 1 from public.takimlar t where t.no = any (s.takimlar) and not t.tanitim))
  order by s.zaman desc limit 1000
$$;

-- Menüdeki sayı: takımın cevaplamadığı soru sayısı.
create function public.juri_soru_bekleyen() returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.juri_soru s
  where (select ozel.takimim()) = any (s.takimlar)
    and not exists (select 1 from public.juri_soru_cevap c where c.soru_id = s.id and c.takim_no = (select ozel.takimim()))
$$;

revoke all on function ozel.juri_soran_mi(), ozel.soru_gorsel_uygun(text[], text), public.juri_soru_kaydet(bigint, int[], text, boolean, boolean, text, text[]),
  public.juri_soru_sil(bigint), public.juri_soru_cevapla(bigint, text, text, text[]), public.juri_sorulari(), public.juri_soru_bekleyen() from public, anon, authenticated;
grant execute on function ozel.juri_soran_mi() to authenticated;
grant execute on function public.juri_soru_kaydet(bigint, int[], text, boolean, boolean, text, text[]), public.juri_soru_sil(bigint),
  public.juri_soru_cevapla(bigint, text, text, text[]), public.juri_soru_bekleyen() to authenticated;
grant execute on function public.juri_sorulari() to anon, authenticated;

-- Görseller: herkese kapalı kova. Bir görseli, bağlı olduğu soruyu ya da cevabı görebilen açar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('soru-gorsel', 'soru-gorsel', false, 409600, array['image/jpeg']) on conflict (id) do nothing;

create function ozel.soru_gorsel_acik(dosya text) returns boolean language sql stable security definer set search_path = '' as $$
  select (select ozel.juri_soran_mi())
    or exists (select 1 from public.juri_soru s where dosya = any (s.gorsel) and ((select ozel.takimim()) = any (s.takimlar)
      or (s.acik and exists (select 1 from public.takimlar t where t.no = any (s.takimlar) and not t.tanitim))))
    or exists (select 1 from public.juri_soru_cevap c join public.juri_soru s on s.id = c.soru_id join public.takimlar t on t.no = c.takim_no
      where dosya = any (c.gorsel) and (c.takim_no = (select ozel.takimim()) or (s.acik and not t.tanitim)))
$$;
revoke all on function ozel.soru_gorsel_acik(text) from public;
grant execute on function ozel.soru_gorsel_acik(text) to anon, authenticated;

create policy soru_gorsel_oku on storage.objects for select to anon, authenticated
  using (bucket_id = 'soru-gorsel' and ozel.soru_gorsel_acik(name));
create policy soru_gorsel_kendi on storage.objects for select to authenticated
  using (bucket_id = 'soru-gorsel' and (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()));
create policy soru_gorsel_ekle on storage.objects for insert to authenticated
  with check (bucket_id = 'soru-gorsel' and not (select ozel.misafir_mi())
    and ((storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()) or ((storage.foldername(name))[1] = 'juri' and (select ozel.juri_soran_mi()))));
