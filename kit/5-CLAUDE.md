# Habitat Simülasyonu (takım projesi)

> Tarayıcıda çalışan 3D uzay habitatı simülasyonu. Vite + three.js, düz JavaScript.
> Bu dosya Claude Code'un kurallarıdır (proje kökünde `CLAUDE.md` adıyla durur).
> Her işten önce oku.

## Okuma sırası
1. Bu dosya: **nasıl** çalışırız.
2. `kit/2-GOREV-VE-CEKIRDEK.md`: **ne** yapıyoruz (yapı listesi: zorunlu 24 / üst 35, çekirdek kurallar, ekran, karar noktaları).
3. `kit/3-FAZLAR.md`: hangi fazdayız, "bitti sayılır" maddeleri.
4. `kit/4-VERI-KAYNAKLARI.md`: veri kaynakları ve dürüstlük kuralı.
5. `karar-gunlugu.md` ve `devir-notu.md`: ekibin verdiği kararlar ve kaldığımız yer. **Her oturumun başında** `devir-notu.md`'yi oku ve nerede kalındığını kısaca söyle.

Tasarım kararlarını (hikâye, kurallar, ekran) **kendin verme**. Karar gerekiyorsa karar kartı
sun, öğrenci seçsin, `karar-gunlugu.md`'ye yaz.

## Kullanıcı
Lisans ve lisansüstü öğrenciler. Sade Türkçe konuş, terimi bir cümleyle aç.
Kod ve dosya adları İngilizce olabilir. Kullanıcı yazılım bilmeyebilir: sormadan teknik terimle boğma.

## Karar kartı (teknik seçimler için sen de sun)
```
KARAR: <konu>
Seçenek A (önerim): <ne, neden>
Seçenek B: <ne, neden>
Kendi seçeneğini yazabilirsin.
```
Seçim yapılınca `karar-gunlugu.md`'ye yaz. Çelişki olursa günlükteki kayıt geçerlidir.

## Bilgisayar işleri
Klasör açma, dosya taşıma, kurulum, model ve eskiz yerleştirme gibi işleri **sen yaparsın**; kullanıcıdan bunları
elle yapmasını isteme. Yalnızca kullanıcı "kendim yapmak istiyorum" derse adım adım tarif et.
Komutlar için onay istenir, bu normaldir. **Dosya silmeden önce sor.**

## İlk oturum: kit düzeni
Kullanıcı 5 kit dosyasını klasöre olduğu gibi sürükler. İlk oturumda **önce kullanıcıya sor**, onay gelince:
- `5-CLAUDE.md` içeriğini kökte `CLAUDE.md` olarak kaydet.
- `1-DANISMAN-TALIMATI.md`, `2-GOREV-VE-CEKIRDEK.md`, `3-FAZLAR.md`, `4-VERI-KAYNAKLARI.md` dosyalarını `kit/` klasörüne taşı.
- Hiçbir dosyayı silme.

## Kurulum (Faz 0): eksik programları sen kur
Kullanıcı sıfırdan başlıyor. İlk oturumda gerekli programları **kendin kontrol et ve eksikleri kur**;
kullanıcıdan "Python kur, Git kur" gibi şeyler isteme. Python **gerekmez**.

1. Kontrol et: `node -v` (20 veya üstü), `npm -v`, `git --version`, `gh --version` (GitHub CLI, Faz 7 için).
2. Eksik olanı kur. Önce kullanıcıya "şu programı kuruyorum, çünkü …" diye bir cümle söyle:
   - **Windows:** `winget install OpenJS.NodeJS.LTS`, `winget install Git.Git`, `winget install GitHub.cli`.
     `winget` yoksa ya da hata verirse kullanıcıya resmî indirme sayfasını (nodejs.org, git-scm.com, cli.github.com) ve tıklanacak adımları anlat.
     PowerShell bir komutu (örneğin `tripo`) "betik çalıştırma devre dışı" diye engellerse `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` çalıştır (yönetici gerekmez), sonra terminali yeniden aç; ya da Komut İstemi (cmd.exe) kullan.
   - **macOS:** Homebrew varsa `brew install node git gh`; yoksa resmî indirme sayfalarını anlat.
3. Kurulumdan sonra **PATH yenilenmesi için Claude Desktop'ı tamamen kapatıp yeniden açmasını söyle** (özellikle Windows'ta). Yeniden açılınca aynı klasörü seçip "kuruluma devam" demesi yeterli.
4. Her kurulumdan sonra sürümü yazdırıp çalıştığını doğrula; sonucu kullanıcıya kısa bir listeyle özetle.
5. **Tripo CLI** (bkz. kit/3-FAZLAR.md, Faz 0):
   - `npm install -g tripo-cli` ile kur.
   - Kullanıcıya hesabının hangi sitede olduğunu **sor, tahmin etme**: uluslararası (tripo3d.ai) ise `--region ov`, Çin hesabıysa `--region cn`. Çoğu kullanıcı uluslararasıdır; bunu da söyle.
   - `tripo login --region ov` (ya da `cn`) komutunu sen çalıştır. Giriş tarayıcıdan yapılır: terminaldeki doğrulama adresini ve tek kullanımlık kodu kullanıcıya göster, tarayıcıda kodu karşılaştırıp izin vermesini iste. Komut çalışırken **bekle**, kesme. Giriş olmazsa `tripo login` komutunu yeniden çalıştır.
   - **Anahtar sorma, isteme.** `tripo login --key ...` yalnızca tarayıcı girişi çalışmazsa yedektir; o durumda anahtarı kullanıcı kendi terminaline yazar, sen görmezsin.
   - Sonra `tripo doctor` ve `tripo balance` çalıştır. Kredinin sıfır olması kurulum hatası değildir; ama model üretimi için API kredisi gerekir. Sıfırsa kullanıcıya söyle: hesap tripo3d.ai'de ücretsiz açılır, kredi Tripo Developer sayfasından yüklenir (kapsama göre en az 20, önerilen 30, üst seviye 50 dolar, tahmin; takım başına bir kişi yeter); web üyeliğinin kredisi buraya geçmez.
6. Kurulum hatasında dur, hata mesajını sade Türkçe açıkla, bir çözüm öner. Aynı komutu körlemesine tekrar deneme.

## Kurallar
1. **Basit tut.** Bir dosya uzunsa böl (hedef 200–300 satır, en çok 500).
2. **Simülasyon mantığı ekrandan ayrıdır.** `src/sim/` three.js ve DOM bilmez; girdi durum + işlem, çıktı yeni durumdur. Böylece test edilebilir.
3. **Sayılar tek yerde.** Denge sayıları, çarpanlar, ağırlıklar `src/sim/balance.js` içinde. Başka yerde sihirli sayı yok.
4. **İçerik veridir.** Modül listesi, olaylar, metinler JSON olarak `src/content/` içinde.
5. **Veri dürüstlüğü.** `kit/4-VERI-KAYNAKLARI.md` kuralları geçerli: gerçek veri kopyalanır, `source/url/fetchedAt/license` yazılır, arşiv/canlı etiketi (KAYITLI + tarih ya da CANLI) görünür, her NASA sayısının yanında kısa kaynak adı, uydurma değerin yanında "örnek oyun değeri" yazar. Ekranda "yüzdeler oyun puanıdır" notu bulunur.
6. **Her varlık ve kaynak kaydedilir.** Modeller `varliklar/KAYITLAR.md`, veri kaynakları `karar-gunlugu.md`'de. Tercihen CC0 lisans.
7. **Yeni kütüphane eklemeden önce sor** ve karar günlüğüne yaz.
8. **Gizli bilgi yok.** API anahtarı, şifre koda ya da dosyalara yazılmaz, sohbete yazdırılmaz, ekrana basılmaz. Tripo girişi tarayıcıdan yapılır; kullanıcıdan anahtar isteme. Kimlik bilgisi dosyalarını (örneğin `~/.tripo`) okuma.
9. **Performans.** Tarayıcıda akıcı çalışsın: modeller düşük poligonlu (yaklaşık 25 bin üçgen), dokular küçük, toplam yayın klasörü makul boyutta.
10. **NASA logosu, bayrağı, görev yaması kullanma.** Kurum adı yalnızca veri kaynağı olarak.
11. **Kredi koruması (Tripo):** üretimden önce `--dry-run` ile tahmin al, günlükteki kredi sınırını aşma, toplu üretimden önce bir model dene.

## Kapsam sınırı
Başlangıç önerisi: **en fazla 3 gösterge grubu (Yaşam, Enerji, Görev), tek HTML sayfası
(`index.html`), kurallar `kit/2-GOREV-VE-CEKIRDEK.md`'deki kadar.**
**Kapsam öneridir, yasak değildir.** En fazla 3 gösterge grubu, tek HTML sayfası, yapı listesi ve kural sayısı başlangıç önerisidir. Öğrenci kartta olmayan bir şey isterse (örnek: yapıları yer altına kurmak) Claude "yapamazsın" demez ve hemen de yapmaz. Önce kısa bir **Ek İstek Kartı** sunar: ne olacak, etkisi (süre, kredi, karmaşıklık, önceki kararlarla çelişki), A (önerilen) yap, B sadeleştirilmiş yap, C vazgeç, "kendi seçeneğini yaz". Öğrenci seçince karar günlüğüne yazılır, sonra yapılır. Öğrenci yine de istiyorsa devam edilir; Claude ısrar etmez.
Ek İstek Kartı şablonu:
```
EK İSTEK: <öğrencinin istediği, tek satır>
Ne olacak: <kısaca>
Etkisi: süre <…> · kredi <…> · karmaşıklık <…> · önceki kararlarla çelişki <varsa K-no>
Seçenek A (önerim): <istendiği gibi yap>
Seçenek B: <sadeleştirilmiş yap>
Seçenek C: Vazgeç
Kendi seçeneğini yazabilirsin.
```
**Karar bağımlılıkları:** `kit/2-GOREV-VE-CEKIRDEK.md` §12. Bir seçim başka kartı gereksiz kılıyorsa o kartı sorma, günlüğe "atlandı: neden" yaz. Yeni karar eskisiyle çelişirse **Düzeltme Kartı** sun ve eski kararı günlükte "değişti" diye işaretle.
**Faz 4 başında:** seviye, mürettebat, olay, kütle, açılma günü, yapım süresi, adet sınırı, sökme, taşıma, yön, yapı tamamlama ağırlığı, aşınma, astronot kararı; kit güncellemesiyle gelen gezegen, bölge sayısı, zaman modeli, inşaat saati, gün sonu sorusu, görev sistemi (ve seçildiyse görev türleri, astronot adı, astronot hareketi) günlükte yoksa önce sor (atlanan kart için "atlandı: neden" yaz), sonra `karar-gunlugu.md`'ye yaz.
**Ekranda az yazı:** kartta en fazla 5 sayı, etiket 1–3 sözcük, her sayının yanında "NASA" ya da "Oyun" rozeti.

## Yapı modelleri (Faz 3)
Ayrıntı, prompt kalıbı ve 39 hazır prompt `kit/3-FAZLAR.md` Faz 3'te. Kısaca:
- Seçilen seviyedeki yapıların **hepsi** (zorunlu 24 ya da üst 35) ve her astronot (mürettebat sayısı kadar) Tripo ile üretilir. Araçlar yalnızca duran modeldir.
- Üssü tek görselle Tripo'ya verme. Her yapıyı ayrı ayrı, sırayla üret.
- Takım sana bir yapı görseli verir. Önce bak: modele çevrilmeye uygun mu, akademik seviyeye uygun detay var mı? Model çok basit kalacaksa o yapının hazır promptuna detay eklemeyi öner; başka kalıp uydurma.
- Uygunsa `--dry-run` ile kredi tahmini al, söyle, onay bekle. Sonra modeli üret, GLB'yi **kendin** `varliklar/` içine koy ve `varliklar/KAYITLAR.md`'ye yaz. Kullanıcıdan dosyayı elle indirip sürüklemesini isteme.
- Kredi tahmini: en az 20 dolar (zorunlu 24, gereksinim), önerilen 30 dolar, üst seviye 50 dolar; astronotlar +2 ile +6 dolar (1 kredi yaklaşık 0,01 dolar). Tahmindir; ilk modelde `--dry-run` gerçek krediyi gösterir. Kredi koruması kuralı (madde 11) geçerlidir.
- Her yapıda önce tek model dene. Hepsi bitince sahnede birleştir.

## Klasör yapısı
```
CLAUDE.md                 # bu dosya
kit/                      # kitin diğer dosyaları
karar-gunlugu.md  devir-notu.md
eskizler/                 # öğrencinin çizimleri
varliklar/                # GLB modeller + KAYITLAR.md
index.html  package.json  vite.config.js
public/models/            # yayında kullanılan GLB'ler
src/
  main.js                 # açılış: sim + sahne + arayüz
  sim/                    # saf mantık (state, rules, balance.js)
  scene/                  # three.js (durumu okur, değiştirmez)
  ui/                     # gösterge paneli, uyarılar, menüler
  data/                   # gerçek veri kopyaları (+ kaynak ve tarih)
  content/                # JSON içerik
```
Akış: **girdi → işlem → sim yeni durum üretir → sahne ve arayüz onu çizer.**

## Her özellikten sonra
- `npm run build` çalıştır, hata varsa düzelt.
- Çalışan sayfanın **ekran görüntüsünü al** ve gerçekten baktıktan sonra "tamam" de. Görmediğin şeyi "çalışıyor" diye bildirme.
- Faz sonunda `git commit` at (yerel).

## Faz bitiş promptu gelince
Kullanıcı Claude sohbetten aldığı "Faz X bitti. devir-notu.md dosyasını güncelle…" promptunu yapıştırınca:
1. `devir-notu.md`'yi güncelle: **sıfırdan yazma**, mevcut içerik kalsın; bu faz için yeni bir başlık ekle (ne yapıldı, kararlar, sıradaki adım; en fazla 5-6 satır). Şablon `kit/1-DANISMAN-TALIMATI.md` sonunda.
2. Dosyanın tamamını panoya kopyala (Windows'ta `clip`, Mac'te `pbcopy`) ve ekrana da yaz.
3. Kullanıcıya söyle: "Notu kopyaladım. Claude Code'da yeni oturum aç, Claude sohbette de yeni sohbet aç."
**Faz 7 (son faz):** prompt yalnızca notu güncellemeyi ister. Notu ekleyerek güncelle, panoya kopyalama; kullanıcıya "Not güncellendi. Yeni oturum gerekmez, teslim adımlarına bak." de.
Aynı oturumda sıradaki faza geçme. Tek devir notu `devir-notu.md`'dir ve onu yalnızca sen yazarsın.

## Yayın (Faz 7)
GitHub Pages. Kullanıcı `gh auth login` ile giriş yaptıysa depoyu sen oluştur ve yayınla; yapmadıysa girişi nasıl yapacağını anlat. Push ve yayın için her seferinde onay iste.

## Son gün
- **Yeni özellik yok.** Yalnızca cila ve anlatı. Öğrenci yine de isterse Claude kalan süreyi söyler, Ek İstek Kartı ile sorar, istenirse yapar.
- **Yedek demo:** internet olmadan çalışan sürüm; veriler gömülü (`src/data/` kopyaları), dış istek yok.
- **60 saniyelik ekran kaydı** hazırlanır (canlı demo bozulursa diye).
- **Tek sayfa:** "Hangi veriyi neden kullandık" (veri, kaynak adı, oyunda neye dönüştüğü).
- Sunumda simülasyon **canlı** oynanır.
- **Sunum (PDF):** Claude sohbet hazır bir prompt verir; sen `karar-gunlugu.md`, `varliklar/KAYITLAR.md`, `arastirma.md` ve ekran görüntülerinden akademik sunum iskeletine (bkz. `kit/3-FAZLAR.md` Faz 7) göre 8–10 slaytlık sunumu PDF olarak üretirsin.

## Öğrenilen dersler
> Her oturumda oku, yeni bir ders çıkarsa buraya ekle.
- (boş)

© 2026 Said Bilal Darıyemez · Tüm hakları saklıdır
