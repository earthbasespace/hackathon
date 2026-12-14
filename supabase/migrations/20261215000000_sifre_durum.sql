-- Takımın güncel şifresi ve son değişikliği kimin yaptığı. Takım hesabını birçok kişi kullanır; şifre değişince
-- herkes Hesabım sayfasında güncel şifreyi, kimin değiştirdiğini ve nasıl (güncelleme / sıfırlama) görür.
-- Bilerek düz metin (hoca kararı): satırı yalnızca o takımın hesabı okur; jüri ve öbür takımlar göremez.
-- Satır yoksa ya da şifre boşsa son değişiklik bu özellikten önce yapılmıştır.
create table public.sifre_durum (
  takim_no int primary key references public.takimlar (no),
  sifre text check (sifre is null or char_length(sifre) between 8 and 72),
  guncelleyen text check (guncelleyen is null or char_length(btrim(guncelleyen)) between 2 and 80),
  islem text not null check (islem in ('guncelle', 'sifirla', 'baslangic')),
  zaman timestamptz not null default now()
);
revoke all on public.sifre_durum from anon, authenticated;
grant select on public.sifre_durum to authenticated;
grant all on public.sifre_durum to service_role;
alter table public.sifre_durum enable row level security;
create policy sifre_takim_oku on public.sifre_durum for select to authenticated using (takim_no = (select ozel.takimim()));

-- Yazma yalnızca bu fonksiyonla: takım no, zaman sunucudan gelir. Ad listeden seçilir ya da "Diğer" ile yazılır.
create function public.sifre_kaydet(p_sifre text, p_ad text, p_islem text) returns void
language plpgsql security definer set search_path = '' as $$
declare t int := ozel.takimim();
begin
  if t is null then raise exception 'takim-degil' using errcode = 'P0001'; end if;
  if p_islem not in ('guncelle', 'sifirla') then raise exception 'islem' using errcode = 'P0001'; end if;
  insert into public.sifre_durum (takim_no, sifre, guncelleyen, islem, zaman)
  values (t, p_sifre, btrim(p_ad), p_islem, now())
  on conflict (takim_no) do update set sifre = excluded.sifre, guncelleyen = excluded.guncelleyen, islem = excluded.islem, zaman = excluded.zaman;
end $$;
revoke all on function public.sifre_kaydet(text, text, text) from public, anon;
grant execute on function public.sifre_kaydet(text, text, text) to authenticated;
