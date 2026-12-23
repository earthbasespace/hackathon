-- Takım profili genişletme: proje adı, özet, araçlar ve ekran görüntüleri. Yalnızca ekleme; var olan sütunlar (kunye dahil) ve kayıtlar değişmez.
alter table public.takim_profil
  add column proje_adi text constraint takim_profil_proje_adi_boy check (char_length(proje_adi) <= 100),
  add column proje_ozet text constraint takim_profil_proje_ozet_boy check (char_length(proje_ozet) <= 280),
  add column araclar text constraint takim_profil_araclar_boy check (char_length(araclar) <= 200),
  add column oyun_acik boolean not null default false;   -- takım isterse Teslim'deki AI APP bağlantısı herkese görünür
grant select (proje_adi, proje_ozet, araclar, oyun_acik), insert (proje_adi, proje_ozet, araclar, oyun_acik), update (proje_adi, proje_ozet, araclar, oyun_acik)
  on public.takim_profil to authenticated;

create table public.takim_ekran (
  id uuid primary key default gen_random_uuid(),
  takim_no integer not null references public.takimlar(no),
  yol text not null unique check (yol ~ '^takim-[0-9]{1,2}/[0-9a-f]{16}\.jpg$'),
  aciklama text check (char_length(aciklama) <= 120),
  sira smallint not null default 0,
  zaman timestamptz not null default now(),
  constraint takim_ekran_yol_takim check (yol like 'takim-' || takim_no || '/%')
);
create index takim_ekran_takim on public.takim_ekran (takim_no, sira);
comment on table public.takim_ekran is 'Oyun ekran görüntüleri; takım başına en çok 10. Dosyalar özel "takim-ekran" kovasında.';

-- Takım başına en çok 10; yeni görüntü sona eklenir.
create function ozel.ekran_ekle() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  perform pg_advisory_xact_lock(7710, new.takim_no);
  if (select count(*) from public.takim_ekran e where e.takim_no = new.takim_no) >= 10 then raise exception 'ekran-sinir'; end if;
  new.sira := (select coalesce(max(e.sira), 0) + 1 from public.takim_ekran e where e.takim_no = new.takim_no);
  new.zaman := now();
  return new;
end $$;
revoke all on function ozel.ekran_ekle() from public, anon, authenticated;
create trigger takim_ekran_ekle before insert on public.takim_ekran for each row execute function ozel.ekran_ekle();

alter table public.takim_ekran enable row level security;
revoke all on public.takim_ekran from anon, authenticated;
grant select, delete on public.takim_ekran to authenticated;
grant insert (takim_no, yol, aciklama), update (yol, aciklama, sira) on public.takim_ekran to authenticated;
create policy takim_ekran_oku on public.takim_ekran for select to authenticated using (takim_no = (select ozel.takimim()) or (select ozel.juri_mi()));
create policy takim_ekran_ekle on public.takim_ekran for insert to authenticated with check (takim_no = (select ozel.takimim()) and not (select ozel.misafir_mi()));
create policy takim_ekran_duzenle on public.takim_ekran for update to authenticated
  using (takim_no = (select ozel.takimim()) and not (select ozel.misafir_mi())) with check (takim_no = (select ozel.takimim()));
create policy takim_ekran_sil on public.takim_ekran for delete to authenticated using (takim_no = (select ozel.takimim()) and not (select ozel.misafir_mi()));

-- Sıralama tek seferde: id listesi yeni sıradır (yalnızca kendi satırları, RLS geçerli).
create function public.ekran_sirala(idler uuid[]) returns void language sql security invoker set search_path to '' as $$
  update public.takim_ekran e set sira = x.n from unnest(idler) with ordinality x(id, n) where e.id = x.id
$$;
revoke all on function public.ekran_sirala(uuid[]) from public, anon;
grant execute on function public.ekran_sirala(uuid[]) to authenticated;

-- Herkese açık "Proje" bölümü. Kişi verisi yok. Oyun bağlantısı yalnızca takım açtıysa döner.
create function public.takim_proje_genel()
returns table (takim_no integer, proje_adi text, ozet text, araclar text, oyun text, ekranlar jsonb)
language sql stable security definer set search_path to '' as $$
  select t.no, p.proje_adi, coalesce(p.proje_ozet, p.kunye), p.araclar,
    case when p.oyun_acik then (select nullif(b.url, '') from public.teslim_baglanti b where b.takim_no = t.no and b.alan = 'simulasyon') end,
    coalesce((select jsonb_agg(jsonb_build_object('yol', e.yol, 'aciklama', e.aciklama) order by e.sira, e.zaman) from public.takim_ekran e where e.takim_no = t.no), '[]'::jsonb)
  from public.takimlar t left join public.takim_profil p on p.takim_no = t.no
  where not t.tanitim or t.no = (select ozel.takimim())
  order by t.no
$$;
revoke all on function public.takim_proje_genel() from public;
grant execute on function public.takim_proje_genel() to anon, authenticated;

-- Özel kova: okuma yalnızca kayıtlı görüntülere, kısa süreli imzalı bağlantıyla.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('takim-ekran', 'takim-ekran', false, 409600, array['image/jpeg']);
create function ozel.ekran_acik(dosya text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.takim_ekran e join public.takimlar t on t.no = e.takim_no where e.yol = dosya and (not t.tanitim or t.no = (select ozel.takimim())))
$$;
revoke all on function ozel.ekran_acik(text) from public;
grant execute on function ozel.ekran_acik(text) to anon, authenticated;
create policy takim_ekran_dosya_oku on storage.objects for select to anon, authenticated
  using (bucket_id = 'takim-ekran' and ozel.ekran_acik(name));
create policy takim_ekran_dosya_kendi on storage.objects for select to authenticated
  using (bucket_id = 'takim-ekran' and (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()));
create policy takim_ekran_dosya_ekle on storage.objects for insert to authenticated
  with check (bucket_id = 'takim-ekran' and (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()) and not (select ozel.misafir_mi()));
create policy takim_ekran_dosya_sil on storage.objects for delete to authenticated
  using (bucket_id = 'takim-ekran' and (storage.foldername(name))[1] = 'takim-' || (select ozel.takimim()) and not (select ozel.misafir_mi()));
