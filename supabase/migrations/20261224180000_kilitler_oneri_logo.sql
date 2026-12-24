-- 1) Takım kilidi: ozel.takim_kilit_zamani() geçince takım hesapları teslim, faz ve profil kaydedemez (okuma sürer, hiçbir kayıt silinmez).
--    Zaman tek yerdedir; değişecekse yalnızca bu işlev yenilenir, sayfalar takim_kilit() ile okur.
create or replace function ozel.takim_kilit_zamani() returns timestamptz language sql immutable set search_path to ''
as $$ select timestamptz '2026-12-26 07:00:00+03' $$;
create or replace function public.takim_kilit() returns table (zaman timestamptz, kilitli boolean) language sql stable security definer set search_path to ''
as $$ select ozel.takim_kilit_zamani(), now() >= ozel.takim_kilit_zamani() $$;
revoke all on function public.takim_kilit() from public;
grant execute on function public.takim_kilit() to anon, authenticated;
create or replace function ozel.takim_kilitliyim() returns boolean language sql stable security definer set search_path to ''
as $$ select ozel.takimim() is not null and now() >= ozel.takim_kilit_zamani() $$;
revoke all on function ozel.takim_kilitliyim() from public;
grant execute on function ozel.takim_kilitliyim() to anon, authenticated;

create or replace function ozel.takim_kilit_denetle() returns trigger language plpgsql security definer set search_path to ''
as $$
begin
  if ozel.takim_kilitliyim() then raise exception 'takim-kilitli' using errcode = '42501'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger a_takim_kilit before insert or update or delete on public.teslim_baglanti for each row execute function ozel.takim_kilit_denetle();
create trigger a_takim_kilit before insert or update or delete on public.teslim_ek for each row execute function ozel.takim_kilit_denetle();
create trigger a_takim_kilit before insert or update or delete on public.faz_bitis for each row execute function ozel.takim_kilit_denetle();
create trigger a_takim_kilit before insert or update or delete on public.takim_faz for each row execute function ozel.takim_kilit_denetle();
create trigger a_takim_kilit before insert or update or delete on public.takim_profil for each row execute function ozel.takim_kilit_denetle();
create trigger a_takim_kilit before insert or update or delete on public.uye_profil for each row execute function ozel.takim_kilit_denetle();
create trigger a_takim_kilit before insert or update or delete on public.takim_ekran for each row execute function ozel.takim_kilit_denetle();
create policy takim_kilit_ekle on storage.objects as restrictive for insert to authenticated with check (not (select ozel.takim_kilitliyim()));
create policy takim_kilit_duzenle on storage.objects as restrictive for update to authenticated using (not (select ozel.takim_kilitliyim()));
create policy takim_kilit_sil on storage.objects as restrictive for delete to authenticated using (not (select ozel.takim_kilitliyim()));

-- 2) Jürinin takım kilidi: her jüri yalnızca kendi puanını kilitler.
create table public.juri_takim_kilit (
  juri_id uuid not null default auth.uid() references auth.users(id),
  takim_no integer not null references public.takimlar(no),
  kilitli boolean not null default true,
  guncelleme timestamptz not null default now(),
  primary key (juri_id, takim_no)
);
alter table public.juri_takim_kilit enable row level security;
revoke all on public.juri_takim_kilit from anon, authenticated;
grant select, insert, update on public.juri_takim_kilit to authenticated;
create policy juri_kilit_oku on public.juri_takim_kilit for select to authenticated using (juri_id = (select auth.uid()));
create policy juri_kilit_ekle on public.juri_takim_kilit for insert to authenticated
  with check (juri_id = (select auth.uid()) and (select ozel.juri_nom()) is not null and not (select ozel.misafir_mi()));
create policy juri_kilit_duzenle on public.juri_takim_kilit for update to authenticated
  using (juri_id = (select auth.uid()) and not (select ozel.misafir_mi())) with check (juri_id = (select auth.uid()));
create trigger juri_kilit_zaman before insert or update on public.juri_takim_kilit for each row execute function ozel.kriter_puan_damgala();

create or replace function ozel.juri_kilit_denetle() returns trigger language plpgsql security definer set search_path to ''
as $$
begin
  if exists (select 1 from public.juri_takim_kilit k where k.juri_id = new.juri_id and k.takim_no = new.takim_no and k.kilitli) then
    raise exception 'juri-kilitli' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger a_juri_kilit before insert or update on public.juri_kriter_puan for each row execute function ozel.juri_kilit_denetle();

-- 3) AI önerisi: yalnızca kişisel jüri hesapları okur; hiçbir hesap siteden yazamaz. Hiçbir toplama girmez.
create table public.juri_ai_oneri (
  takim_no integer not null references public.takimlar(no) check (takim_no between 1 and 11),
  kategori text not null check (kategori in ('A', 'B', 'C', 'D', 'E')),
  kriter smallint not null check (kriter between 1 and 10),
  puan smallint not null check (puan between 1 and 5),
  gerekce text, arti text, eksi text,
  guncelleme timestamptz not null default now(),
  primary key (takim_no, kategori, kriter)
);
alter table public.juri_ai_oneri enable row level security;
revoke all on public.juri_ai_oneri from anon, authenticated;
grant select on public.juri_ai_oneri to authenticated;
create policy ai_oneri_oku on public.juri_ai_oneri for select to authenticated
  using ((select ozel.juri_nom()) is not null and not (select ozel.misafir_mi()));

-- 4) Jüri profilinde ikinci logo (şirket)
alter table public.juri_profil add column sirket_logo text
  constraint juri_profil_sirket_logo_check check (sirket_logo ~ '^juri-[0-9]{1,2}/logo-[0-9a-f]{16}\.(jpg|webp)$');
alter table public.juri_profil add constraint juri_profil_sirket_logo_klasor check (sirket_logo is null or sirket_logo like 'juri-' || no || '/%');
grant update (sirket_logo) on public.juri_profil to authenticated;
create or replace function ozel.juri_gorseli_mi(p_ad text) returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.juri_profil where foto = p_ad or logo = p_ad or sirket_logo = p_ad) $$;
drop function public.juri_profil_genel();
create function public.juri_profil_genel()
returns table (no smallint, grup text, ad text, unvan text, konum text, uzmanlik text, kurum text, pozisyon text, egitim text, biyografi text,
  calismalar text, linkedin text, kurum_link text, sirket_link text, sosyal_link text, foto text, logo text, sirket_logo text, alanlar text[])
language sql stable security definer set search_path to ''
as $$
  select p.no, p.grup, p.ad, p.unvan, p.konum, p.uzmanlik, p.kurum, p.pozisyon, p.egitim, p.biyografi, p.calismalar,
    p.linkedin, p.kurum_link, p.sirket_link, p.sosyal_link, p.foto, p.logo, p.sirket_logo,
    array(select x from unnest(y.alanlar) x where x <> all (y.ai_adina) order by x)
  from public.juri_profil p join public.juri_yetki y on y.no = p.no
  order by p.no
$$;
revoke all on function public.juri_profil_genel() from public;
grant execute on function public.juri_profil_genel() to anon, authenticated;

-- 5) Koordinatör DR olmayabilir ("Koordinatör"): herkese açık sayıda koordinatör sayılır, "diğer" sayılmaz.
create or replace function public.takim_profil_genel()
returns table (takim_no integer, ad text, kunye text, mini_aciklama text, dr integer, yl integer, l integer, k12 integer, diger integer)
language sql stable security definer set search_path to ''
as $$
  select t.no, p.ad, p.kunye, p.mini_aciklama,
    count(u.ad) filter (where u.unvan like 'DR%' or u.unvan = 'Koordinatör')::integer,
    count(u.ad) filter (where u.unvan like 'YL%')::integer,
    count(u.ad) filter (where u.unvan like 'L ·%')::integer,
    count(u.ad) filter (where u.unvan like 'K12%')::integer,
    count(u.ad) filter (where u.unvan not like 'DR%' and u.unvan <> 'Koordinatör' and u.unvan not like 'YL%' and u.unvan not like 'L ·%' and u.unvan not like 'K12%')::integer
  from public.takimlar t
  left join public.takim_profil p on p.takim_no = t.no
  left join public.uyeler u on u.takim_no = t.no
  where not t.tanitim or t.no = (select ozel.takimim())
  group by t.no, p.ad, p.kunye, p.mini_aciklama
  order by t.no
$$;
