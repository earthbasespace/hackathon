-- 1) Takım sayfalarının girişli kümesi ("Neden?" notlarıyla): ayrı özel kova. Yalnızca profili olan girişli kullanıcı okur; anon hiç okuyamaz.
--    Girişsiz küme (takim-sayfalari) ve politikası (takim_sayfalari_girissiz_oku) aynen kalır. Listeleme kapalıdır.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('takim-sayfalari-giris', 'takim-sayfalari-giris', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy takim_sayfalari_giris_oku on storage.objects for select to authenticated
  using (bucket_id = 'takim-sayfalari-giris' and (select ozel.uye_mi())
    and coalesce((select storage.operation()), '') not like '%list%');

-- 2) Giriş onayları: her girişte yeni satır. Kim, hangi takım ve zaman sunucuda yazılır; satır değiştirilemez ve silinemez.
create table public.onay_kayit (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null references auth.users (id) on delete cascade,
  takim_no int references public.takimlar (no),
  etiket text not null,
  kvkk boolean not null check (kvkk),
  ucret boolean not null check (ucret),
  kurallar boolean not null check (kurallar),
  zaman timestamptz not null default now()
);
create index onay_kayit_kullanici on public.onay_kayit (kullanici_id, zaman desc);
create index onay_kayit_takim on public.onay_kayit (takim_no);

-- 3) Geri bildirim: girişli kullanıcı ekler, jüri okur. Hesap başına 24 saatte en çok 30 mesaj (takımın tek hesabını birçok kişi kullanır).
create table public.geri_bildirim (
  id bigint generated always as identity primary key,
  kullanici_id uuid not null references auth.users (id) on delete cascade,
  takim_no int references public.takimlar (no),
  etiket text not null,
  mesaj text not null check (char_length(btrim(mesaj)) between 1 and 1000 and char_length(mesaj) <= 1000),
  zaman timestamptz not null default now()
);
create index geri_bildirim_kullanici on public.geri_bildirim (kullanici_id, zaman desc);
create index geri_bildirim_takim on public.geri_bildirim (takim_no);

create function ozel.kimlik_damgala() returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.profiller;
begin
  select * into p from public.profiller where kullanici_id = auth.uid();
  if not found then raise exception 'profil yok' using errcode = '42501'; end if;
  new.kullanici_id := p.kullanici_id;
  new.takim_no := p.takim_no;
  new.etiket := case when p.rol = 'juri' then 'Jüri / Organizatör' else 'Takım ' || p.takim_no end;
  new.zaman := now();
  if tg_table_name = 'geri_bildirim' then
    perform pg_advisory_xact_lock(hashtext(p.kullanici_id::text));
    if (select count(*) from public.geri_bildirim g where g.kullanici_id = p.kullanici_id and g.zaman > now() - interval '24 hours') >= 30 then
      raise exception 'gunluk-sinir' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
revoke all on function ozel.kimlik_damgala() from public;
create trigger kimlik_damgala before insert on public.onay_kayit for each row execute function ozel.kimlik_damgala();
create trigger kimlik_damgala before insert on public.geri_bildirim for each row execute function ozel.kimlik_damgala();

revoke all on public.onay_kayit, public.geri_bildirim from anon, authenticated;
grant select on public.onay_kayit, public.geri_bildirim to authenticated;
grant insert (kvkk, ucret, kurallar) on public.onay_kayit to authenticated;
grant insert (mesaj) on public.geri_bildirim to authenticated;
grant all on public.onay_kayit, public.geri_bildirim to service_role;
alter table public.onay_kayit enable row level security;
alter table public.geri_bildirim enable row level security;

create policy onay_ekle on public.onay_kayit for insert to authenticated with check (kullanici_id = (select auth.uid()));
create policy onay_oku on public.onay_kayit for select to authenticated using ((select ozel.juri_mi()));
create policy geri_ekle on public.geri_bildirim for insert to authenticated with check (kullanici_id = (select auth.uid()));
create policy geri_oku on public.geri_bildirim for select to authenticated using ((select ozel.juri_mi()));

-- 4) Teslim özeti: her takımın neyi yüklediği (dolu / boş), fazı ve son güncellemesi. Bağlantı değeri hiçbir sütunda dönmez.
--    teslim_baglanti kuralları değişmez: takım yalnızca kendi bağlantılarını okur.
create function public.teslim_ozet()
returns table (takim_no int, faz smallint, simulasyon boolean, yedek boolean, veri boolean, sunum boolean, gunluk boolean,
  diger1 boolean, diger2 boolean, guncelleme timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.no, f.faz,
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'simulasyon'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'yedek'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'veri'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'sunum'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'gunluk'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'diger1'), false),
    coalesce(bool_or(b.url <> '') filter (where b.alan = 'diger2'), false),
    greatest(max(b.guncelleme), f.guncelleme)
  from public.takimlar t
  left join public.takim_faz f on f.takim_no = t.no
  left join public.teslim_baglanti b on b.takim_no = t.no
  where (select ozel.uye_mi())
  group by t.no, f.faz, f.guncelleme
  order by t.no
$$;
revoke all on function public.teslim_ozet() from public, anon;
grant execute on function public.teslim_ozet() to authenticated;
