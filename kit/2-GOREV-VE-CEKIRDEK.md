# 2 · Görev ve Çekirdek Kurallar

> Hem Claude sohbet hem Claude Code bu dosyayı okur. Buradaki sayıların çoğu
> **başlangıç değeridir**; takım karar kartlarıyla değiştirir.

## 1. Görev

**Yarışma:** EarthBase Hackathon: Milli Ay Üssü App Tasarımı Yarışması.

Bir uzay habitatı simülasyonu tasarlayıp **tarayıcıda çalışan 3D bir uygulama** olarak yapıyorsunuz.

**Kitle:** lisans ve lisansüstü öğrenciler. Ürün bir çocuk oyunu değil;
yerleşim kararlarının sonuçlarını gösteren bir **simülasyon / tasarım test aracı**. Puan, süre
ve hikâye gibi oyun öğeleri istenirse eklenir, zorunlu değildir.

**Temel fikir:** Oyuncu (mimar) yapı listesinden istediklerini bir ızgaraya yerleştirir. Yerleşim sonucu
değiştirir: koridorla bağlanan modül çalışır, yan yana gelenler birbirinin verimini etkiler, kaynaklar
her gün hesaplanır, **görev başarı yüzdesi** yerleşimin kalitesini gösterir.

## 2. Yöntem: sen karar verirsin

Teknik işi Claude Code yapar. Sizin işiniz **karar vermek, çıktıyı görmek, düzelttirmek**.
Her fazda sohbet size karar kartları sorar. Önerisi hazır olur, ama kendi seçeneğinizi yazabilirsiniz.
Özgünlük kararlarınızdan gelir: bölge, kurallar, yapı tasarımları.

## 3. İlke

**Her kararın bir bedeli olsun.** Bedava ve tamamen güvenli seçenek yoktur: her modül güç harcar
ve yer kaplar, her yerleşim bir şey kazandırıp bir şey kaybettirir.
**Basit ama doğru, güzel ama yanlıştan iyidir.**

## 4. Yapılar: iki seviye

- **Zorunlu: 24 yapı.** Jüri değerlendirmesine girer (ağırlık jüriyle netleşecek, teyit bekliyor).
- **Üst: 35 yapı** (24 + aşağıdaki 11). Ek puan getirir. Başka seviye yoktur.
- Takım seçtiği seviyedeki yapıların **hepsini** Tripo ile hazırlar; oyuncu simülasyonda istediğini yerleştirir.
- **Etiket:** NASA = resmî NASA kaynağında karşılığı var (`4-VERI-KAYNAKLARI.md`). Oyun = takımın oyun kuralı.
- Sayılar bu tabloda yoktur: NASA sayıları `4-VERI-KAYNAKLARI.md`'de, oyun değerleri karar kartlarında.

### Zorunlu 24

| # | Yapı | Kategori | Ne yapar | Etiket |
|---|---|---|---|---|
| 1 | Reaktör | Güç | Sürekli elektrik üretir; yaşam alanından uzak durur | NASA |
| 2 | Batarya | Güç | Enerjiyi depolar, gece ve kesintide verir | NASA |
| 3 | Elektrik rölesi | Güç | Elektriği uzaktaki yapılara iletir | NASA |
| 4 | Menzil genişletici | Güç | Güç ve bağlantı menzilini uzatır | Oyun |
| 5 | Yaşam desteği | Yaşam alanı | Oksijen üretir, CO2 temizler | NASA |
| 6 | Uyku alanı | Yaşam alanı | Mürettebatın özel uyku yeri (temiz alan) | NASA |
| 7 | Mutfak ve gıda deposu | Yaşam alanı | Yemek hazırlar, yiyeceği saklar (temiz alan) | NASA |
| 8 | Hijyen ve egzersiz | Yaşam alanı | Sağlık ve kondisyonu korur (kirli alan) | NASA |
| 9 | Sera | Yaşam alanı | Yiyecek üretir, ikmali azaltır | Oyun |
| 10 | Revir | Yaşam alanı | Sağlık bakımı verir | NASA |
| 11 | Koridor | Yaşam alanı | Basınçlı yapıları birbirine bağlar | NASA |
| 12 | Hava kilidi | Yaşam alanı | İç ile dış arasında güvenli geçiş | NASA |
| 13 | İniş alanı | Lojistik | Mekik iner, ikmal gelir; yaşam alanından uzak durur | NASA |
| 14 | Rover garajı | Lojistik | Araçları korur ve şarj eder | Oyun |
| 15 | Araç park | Lojistik | Araçların açık park ve şarj yeri | Oyun |
| 16 | Yol | Lojistik | Yapıları dışarıdan bağlar, trafiği taşır | Oyun |
| 17 | Kargo deposu | Lojistik | Katı malzeme ve yedek parçayı saklar | Oyun |
| 18 | Sıvı deposu | Lojistik | Su ve sıvıları saklar | Oyun |
| 19 | Su geri kazanım | Sanayi | Kullanılmış suyu geri kazanır | NASA |
| 20 | Su rafinerisi | Sanayi | Buzlu regolitten su çıkarır | NASA |
| 21 | Merkez yapı | Sanayi | Üssün ana düğümü ve kontrol merkezi | Oyun |
| 22 | Soğutma | Sanayi | Fazla ısıyı radyatörle atar | NASA |
| 23 | Radyasyon sığınağı | Koruma ve bilim | Güneş patlamasında mürettebatı korur | NASA |
| 24 | Bilim istasyonu | Koruma ve bilim | Ölçüm yapar, bilim puanı üretir | NASA |

### Yalnızca üst seviyede olan 11

| # | Yapı | Kategori | Ne yapar | Etiket |
|---|---|---|---|---|
| 25 | Maden sahası | Sanayi | Regolit ve buz çıkarır | NASA |
| 26 | Kargo iniş aracı | Lojistik | Büyük yük indirir | NASA |
| 27 | Sensör dizisi | Koruma ve bilim | Çevreyi ve olayları izler | Oyun |
| 28 | Buggy | Araç | Kısa mesafe hızlı ulaşım | Oyun |
| 29 | Keşif rover | Araç | Uzak bölgeleri keşfeder | NASA |
| 30 | Dozer | Araç | Zemini düzler, set yapar; inşaat kapasitesi +1 | NASA |
| 31 | Forklift | Araç | Kargoyu taşır ve istifler | Oyun |
| 32 | Mobil 3D yazıcı | Araç | Yerinde parça basar | Oyun |
| 33 | Tarayıcı | Araç | Araziyi tarar | Oyun |
| 34 | Ekskavatör | Araç | Regolit kazar; inşaat kapasitesi +1 | NASA |
| 35 | Kamyon | Araç | Malzeme ve kargo taşır | NASA |

- **Araçlar** yalnızca duran 3D modeldir, sürülmez.
- **Mürettebat:** Faz 2'de kartla seçilir (1–4 kişi, öneri 4). Her astronot ayrı 3D modeldir (sayı kadar).
- **Ek modeller** (24 ve 35'e sayılmaz, isteğe bağlı): regolit kaya (küçük ve büyük), güneş paneli direği, iletişim anteni.

## 5. Çekirdek kurallar

1. **Bağlan ya da çalışma.** Modüller koridor ya da hava kilidiyle bağlanır. Bağlı olmayan modül gri görünür ve çalışmaz. (NASA: modüller düğüm ve hava kilidiyle bağlanır; üs tek küme olmak zorunda değildir.)
2. **Günlük denge.** Her gün modüller oksijen, su, yiyecek ve güç üretir ya da tüketir. Biri sıfıra inerse başarı yüzdesi hızla düşer.
3. **Komşuluk.** Yan yana gelen modüller birbirinin verimini değiştirir (aşağıdaki tablo).
4. **Mesafe.** Güç (reaktör) yaşam alanından **uzak** olmalıdır. NASA'ya göre fisyon reaktörü habitattan 1 km'den uzaktadır; oyunda bu ölçeklenir (en az 3 kare: örnek oyun değeri, değiştirebilirsiniz).
5. **Bölge.** Seçilen bölge güneş verimi, su erişimi ve ısı kaybını değiştirir:
   - **Krater kenarı (güneşli sırt):** güneş yüksek, su uzak. NASA Ay üssü planında paneller güneşli sırtlara kurulur.
   - **Kalıcı gölge:** buz bol, güneş yok, ısı kaybı yüksek.
   - **Mars ekvator ovası:** toz güneşi düşürür, CO2'den oksijen üretilebilir.
6. **Moral (0–100).** Uyku / özel alan, egzersiz ve hijyen varsa her gün artar, yoksa düşer; düşük moral verimi düşürür.
7. **Seçilirse:** olaylar (geri sayımlı ön uyarıyla), ikmal (iniş alanı varsa), bilim puanı, kütle bütçesi. Ayrıntı: `3-FAZLAR.md` Faz 2 ve 4.

### Zaman, sınır ve yerleşim

Hepsi **Oyun** değeridir; takım Faz 2'de karar kartıyla değiştirir.

**Açılma günü** (her yapı belli bir günde açılır; 10 günlük oyun için öneri):

| Gün | Açılan yapılar |
|---|---|
| 1 | İniş alanı, reaktör, koridor, hava kilidi, yaşam desteği, uyku alanı, yol |
| 2 | Batarya, elektrik rölesi, su geri kazanım, mutfak ve gıda deposu, hijyen ve egzersiz, kargo deposu, merkez yapı |
| 3 | Sera, revir, sıvı deposu, araç park, rover garajı, soğutma, radyasyon sığınağı, bilim istasyonu |
| 4 | Su rafinerisi, menzil genişletici, maden sahası (üst), kargo iniş aracı (üst), sensör dizisi (üst) |
| 5 | Dozer, ekskavatör, kamyon, forklift (üst) |
| 6 | Buggy, keşif rover, mobil 3D yazıcı, tarayıcı (üst) |

14 günlük oyunda açılma günleri aynı kalır.

**Yapım süresi** (Oyun değeri):

| Süre | Yapılar |
|---|---|
| 2 saat | Koridor, yol, araç park |
| 6 saat | Hava kilidi, elektrik rölesi, kargo deposu, sıvı deposu · üst: sensör dizisi, buggy, keşif rover, forklift, tarayıcı |
| 12 saat | Batarya, su geri kazanım, hijyen ve egzersiz, soğutma, menzil genişletici · üst: dozer, ekskavatör, kamyon, mobil 3D yazıcı |
| 1 gün | Yaşam desteği, uyku alanı, mutfak ve gıda deposu, revir, sera, iniş alanı, rover garajı, merkez yapı, bilim istasyonu, radyasyon sığınağı · üst: maden sahası, kargo iniş aracı |
| 2 gün | Reaktör, su rafinerisi |

- **Bir tur = 1 gün = 24 saat.** Kısa inşaatlar aynı gün içinde sırayla bitebilir.
- **Tur tabanlı inşaat:** yapı inşaat kuyruğuna girer, süre dolunca çalışır. İnşaat sırasında yer kaplar, çalışmaz.
- **Gün bütçesi (kit güncellemesi):** oyuncunun günü 24 saattir; işler (ve Faz 2'de inşaat saati açık seçildiyse inşaat başlatma, taşıma, sökme) bu bütçeden saat düşer. Yapım süreleri kuyruk süresidir; zorunlu 24'ün seçilen sürede sığması (denge testi) aynen geçerlidir. Ayrıntı: `3-FAZLAR.md` Faz 2 ek kartları.
- **İnşaat kapasitesi:** aynı anda en fazla 2 inşaat. Üst seviyede ekskavatör ve dozer **her biri** kapasiteyi +1 artırır; ikisi birlikte en çok +2, yani toplam 4 inşaat (araçlar yine duran modeldir).
- **Süre seçimi (10 ya da 14 gün) bir zorluk ayarıdır:** 10 gün zor, 14 gün rahat. İki sürede de zorunlu 24 yapı sığabilmeli; Faz 4 denge testinde kontrol edilir. (Zorunlu 24'ün toplam yapım süresi yaklaşık 18 inşaat-günüdür; 2 inşaatla 10 günde yaklaşık 9. günde biter.)
- **Adet sınırı:** koridor ve yol sınırsız (bedeli alan ve kütle). İniş alanı 1, merkez yapı 1, revir 1; reaktör, su rafinerisi, radyasyon sığınağı, bilim istasyonu 1–2. Diğerlerini mürettebat sayısı ve kütle bütçesi sınırlar.
- **Sökme ve taşıma ayrı kurallardır, ikisi de süre alır:** sökme yapım süresinin dörtte biri, taşıma yapım süresinin yarısı. Sökülen yapıyı yeniden kurmak için gereken malzeme yarıya iner (%50 geri gelir).
- **Yön:** yapı 90 derece döner; süre almaz.
- **Oyun sonu:** seçilen süre (10 ya da 14 gün) dolunca biter. Oksijen, su ya da gıda sıfırlanırsa erken biter (başarısız). Bitişte kısa rapor: "Zorunlu 24'ten X yapı tamamlandı", eksik yapıların listesi ve kaybettirdiği puan.
- **Aşınma:** yerleşim trafikle ve iniş alanının kaldırdığı toz ve kayayla aşınır; bu yüzden iniş alanı yaşam alanından uzak durur. NASA: Apollo 12'nin inişinde savrulan toz ve taş, yaklaşık 160 m ötedeki Surveyor 3'ü aşındırdı. Yapı aşınması ve bakım: üst seviyede isteğe bağlı kart.
- **Zorunlu 24'te ayrıca kartla sorulur:** depolama kapasitesi (batarya, kargo deposu, sıvı deposu) · gece-gündüz döngüsü (NASA: Ay'da çoğu yerde gece yaklaşık 14 gün sürer, kutuplarda değişir; oyundaki süre Oyun) · yerleştirilemez alan (çukur, eğim).

### Komşuluk tablosu (hepsi örnek oyun değeri, ±%20)

Temiz alan: uyku, mutfak ve gıda deposu, bilim. Kirli alan: hijyen ve egzersiz.
(NASA NextSTEP habitat çalışmalarındaki temiz/kirli bölge ilkesi.)

| Yan yana | Etki |
|---|---|
| mutfak ve gıda deposu + uyku alanı | + |
| mutfak ve gıda deposu + bilim istasyonu | + |
| sera + su geri kazanım | + |
| sera + mutfak ve gıda deposu | + |
| mutfak + hijyen/egzersiz | − |
| uyku alanı + hijyen/egzersiz | − |
| güç (reaktör) + uyku alanı | − (mesafe kuralıyla uyumlu) |

### Başarı yüzdesi (örnek formül)

Yaşam desteği (oksijen/su/yiyecek karşılanma) %30 + yapı tamamlama (kurulan / 24 × %30) + mürettebat kapasitesi %15 +
enerji dengesi %15 + az ikmal %10. Örnek: 12/24 yapı kuruluysa tamamlama bileşeni 15 puan; sonuç sık sık %40–50 civarı çıkabilir.
Hedef: sürenin sonunda %80. Oyun puanıdır. Bu **örnektir**, takım değiştirebilir; gerçek bir sabit gibi sunulmaz.

> **Önemli:** Çarpanlar ve yüzdeler **oyun kuralıdır**, NASA verisi değildir; arayüzde
> "oyun kuralı" diye yazılır. Yüzdeler oyun puanıdır. Gerçek veri yalnızca
> `4-VERI-KAYNAKLARI.md`'deki kaynaklardan gelir ve kaynağı gösterilir.

## 6. Ekran

- **Üst panel en fazla 3 grup:** Yaşam (oksijen, su/yiyecek, moral) · Enerji (güç) · Görev (başarı %, gün, bilim puanı).
  Her göstergede bar + sayı + ± akış. Sürekli görünür: "Mürettebat: N · Gün X/Y".
- Kaynak **%20'nin altına** inince göstergesi kırmızı yanıp söner; sorunlu modülün üstünde ikon belirir.
- **Yerleştirme önizlemesi:** modülü koymadan önce "önce → sonra" etkisi görünür (yeşil +, kırmızı −).
- **Zaman kontrolü:** gün 24 saatlik bütçedir; her iş saat harcar, zaman kendi kendine akmaz. Her zaman "Günü bitir" düğmesi. Duraklat / 1x / 2x yalnızca Faz 2'de otomatik akış (zaman modeli B) seçildiyse. Olay seçildiyse geri sayımlı uyarı şeridi.
- **Az yazı, az sayı:** bir kartta en fazla 5 sayı, etiket 1–3 sözcük, her sayının yanında "NASA" ya da "Oyun" rozeti. Ekranı yazıya boğma.
- **Oyun bitince** kısa bir rapor (zorunlu 24'ten kaçı tamamlandı, eksikler ve kaybettirdiği puan; erken bittiyse ne bitti, neden) ve "tekrar dene" düğmesi.
- Harita ya işe yarar ya da yoktur. Mümkünse gerçek bir Ay ya da Mars bölgesi kullanılır.

## 7. Karar noktaları (hangi fazda ne sorulur)

| Faz | Karar | Başlangıç önerisi |
|---|---|---|
| 1 | Bölge ve kısa hikâye | 1 bölge seç; Mars ovası ya da Ay kutbu |
| 1 | Gezegen (ek kart) | Ay (yarışma adı Milli Ay Üssü) |
| 1 | Bölge sayısı ve başlangıç bölgesi (ek kart) | 3–4 bölge; arazi NASA iniş/aday noktalarından |
| 1 | Veri kaynağı (ek kart) | NASA + Türkiye Uzay Ajansı |
| 2 | Zaman modeli (ek kart) | Yalnız saat harcama + "Günü bitir" |
| 2 | İnşaat saati (ek kart) | Açık: başlatma, taşıma, sökme günden saat düşer |
| 2 | Gün sonu sorusu (ek kart) | Kalan saat 2 ve altı ya da önemli işler bitince |
| 2 | Görev sistemi; görev türleri; astronot adı (ek kart) | Yapı eylemleri; 3 görev türü; ad öğrenciden |
| 2 | Faktör kuralları (ek kart) | Her gruptan en az bir faktör; 2–3 kapalı döngü zinciri |
| 3 | Astronot hareketi (ek kart, yalnız görev sistemi C) | Kararı Faz 3'te, uygulaması Faz 4'te |
| 2 | **Seviye** | Zorunlu 24 (üst 35 isteğe bağlı, ek puan) |
| 2 | **Simülasyon süresi (zorluk)** | **10 gün** (zor) ya da 14 gün (rahat). İki sürede de zorunlu 24 sığmalı |
| 2 | Mürettebat · olaylar · kütle bütçesi (isteğe bağlı) | 4 kişi · güneş patlaması · kütle bütçesi kapalı |
| 2 | Yapı listesi | Zorunlu 24 (yukarıdaki tablodan başla) |
| 2 | Açılma günü, yapım süresi, inşaat kapasitesi | Yukarıdaki öneri; aynı anda 2 inşaat |
| 2 | Adet sınırı; sökme, taşıma ve yön | Yukarıdaki öneri (sökme 1/4, taşıma 1/2 süre, %50 malzeme geri) |
| 2 | Depolama, gece-gündüz, yerleştirilemez alan | Ekip seçer |
| 2 | Aşınma ve bakım (üst seviye, isteğe bağlı) | Kapalı |
| 2 | Bağlanma, komşuluk ve mesafe | Yukarıdaki tablolardan başla |
| 2 | Başarı formülü ve kaybetme koşulu | Yukarıdaki örnek formül |
| 2 | Yapı tamamlama ağırlığı | %30 |
| 3 | Yapı görselleri ve stil | Her modül için ayrı görsel (Flow / Gemini ya da kendi eskizi) |
| 3 | Tripo ile üretim | Seçilen seviyedeki yapıların hepsi; akademik seviyeye uygun detay |
| 3 | Astronot modelleri | Mürettebat sayısı kadar, her biri ayrı model |
| 4 | Başta: eksik kart kontrolü | Seviye, mürettebat, olay, kütle, açılma, süre, sınır, yön, aşınma, astronot; gezegen, bölge sayısı, zaman modeli, inşaat saati, gün sonu sorusu, görev sistemi (seçildiyse görev türü, astronot adı, astronot hareketi) günlükte yoksa sor; atlananı "atlandı: neden" diye yaz |
| 4 | Denge sayıları | Ekip test eder; seçilen sürede zorunlu 24 sığıyor mu bakar |
| 5 | Göstergeler ve uyarı biçimi | 3 grup: Yaşam, Enerji, Görev |
| 5 | Ana menü, açılış sahnesi, mini harita, gün sonu özeti, yönlendirme (ek kart) | Menü: Başla/Devam, Kaydet, Bilgi ve kaynaklar, Ayarlar; "Sıradaki işler" listesi |
| 6 | Neyin sadeleşeceği | Test notlarına göre |
| 7 | Sunumda öne çıkacak kısım | Ekip seçer |
| 1–7 | Serbest kart (her fazın sonunda) | "Değiştirmek istediğin bir şey var mı?" |

## 8. Bu hafta yapılmayacaklar

Yükseltme seviyeleri, personel ve vardiya ataması, kargo roketi paketleme oyunu, sürülebilen araç
(bütün araçlar yalnızca duran 3D modeldir; dozer ve ekskavatör yalnızca inşaat kapasitesini artırır),
onarım mini oyunu, elektrik ve boru için ayrı ağlar (tek bağlantı ağı yeterli),
Unity ve Blender.
Bu liste öneridir. **Kapsam öneridir, yasak değildir.** En fazla 3 gösterge grubu, tek HTML sayfası, yapı listesi ve kural sayısı başlangıç önerisidir. Öğrenci kartta olmayan bir şey isterse (örnek: yapıları yer altına kurmak) Claude "yapamazsın" demez ve hemen de yapmaz. Önce kısa bir **Ek İstek Kartı** sunar: ne olacak, etkisi (süre, kredi, karmaşıklık, önceki kararlarla çelişki), A (önerilen) yap, B sadeleştirilmiş yap, C vazgeç, "kendi seçeneğini yaz". Öğrenci seçince karar günlüğüne yazılır, sonra yapılır. Öğrenci yine de istiyorsa devam edilir; Claude ısrar etmez. Görev sistemi C (astronotun yapıya yürümesi) vardiya ataması değildir; isteğe bağlı karttır.

## 9. Teslim (taslak; resmî biçim teyit bekliyor)

- Çalışan simülasyon bağlantısı (GitHub Pages); sunumda canlı oynanır
- İnternet olmadan çalışan yedek demo (veri gömülü) ve 60 saniyelik ekran kaydı
- Tek sayfa: "Hangi veriyi neden kullandık"
- Kısa sunum: problem, veri, kurallar, ekran görüntüleri, öğrenilenler
- Karar günlüğü (`karar-gunlugu.md`)

## 10. Değerlendirme (taslak)

Jüri **zorunlu 24 yapı** seviyesine bakar; üst seviye (35 yapı) ek puan getirir. Seviye ağırlığı jüriyle netleşecek (teyit bekliyor).
Başlıklar: bilimsel doğruluk (veriyi doğru kullanma), mimari ve mekânsal kurgu, kullanıcı deneyimi (gösterge, uyarılar), özgünlük, sunum. Ağırlıklar ve nihai ölçütler jüri ile netleşecek (teyit bekliyor).

## 11. Takvim

Sitedeki Takvim sayfasıyla aynıdır (saatler Türkiye saati).

| Tarih | Saat | Etkinlik |
|---|---|---|
| 8 Aralık 2026 | 13.30–15.20 | Tanıtım semineri (Gazi Üniversitesi Mimarlık Bölümü, Maltepe) |
| 11 Aralık 2026 | 09.00 | App platformunun erişime açılması |
| 15 Aralık 2026 | 09.00–15.20 | Takım çalışmaları (yüz yüze ve/veya çevrim içi)* |
| 22 Aralık 2026 | 09.00–15.20 | Takım çalışmaları (yüz yüze ve/veya çevrim içi)* |
| 26 Aralık 2026 | 07.00 | Projelerin son teslim saati |
| 26 Aralık 2026 | 10.00–18.00 | Kolokyum (TMMOB Mimarlar Odası Ankara Şubesi, Kızılay) |

\* Takımlar, 15 ve 22 Aralık'taki planlı çalışma oturumlarına ek olarak, üyelerinin uygun olduğu gün ve saatlerde yüz yüze veya çevrim içi bir araya gelerek projelerini geliştirebilir.

## 12. Karar bağımlılıkları

Bir seçim bazı kartları gereksiz kılar. Atlanan kart sorulmaz; karar günlüğüne **"atlandı: neden"** yazılır.
Yeni bir karar eskisiyle çelişirse Claude bir **Düzeltme Kartı** sunar (eski karar, yeni karar, etkisi) ve eski karar günlükte **"değişti"** diye işaretlenir.

| Seçim | Sonuç | Atlanan kartlar |
|---|---|---|
| Gezegen: Ay | Ay bölgeleri ve Ay verisi; uzun gece olayı sorulur | Toz fırtınası olayı isteğe bağlı (Ay'da zayıf) |
| Gezegen: Mars | Mars bölgeleri ve Mars verisi; toz fırtınası olayı sorulur | Uzun gece olayı |
| Gezegen: İkisi | Oyun başında gezegen seçilir; her gezegen için ayrı bölge, olay ve veri (iş ve kredi artar) | Yok |
| Görev sistemi A (yalnız inşa) | Yapı eylemi ve astronot görevi yok | Görev türleri, astronot adı, astronot hareketi |
| Görev sistemi B (yapı eylemleri) | Yapıya tıklanır, eylem saat ve güç harcar; astronot modeli duran kalır | Astronot hareketi (model duran) |
| Görev sistemi C (astronotlu) | Astronot yapıya yürür, yürüme süresi saatten düşer; tur tabanlı | Yok (görev türleri, astronot adı, astronot hareketi sorulur) |
| Zaman modeli A (yalnız saat harcama) | "Günü bitir" düğmesi; zaman kendiliğinden akmaz | 1x / 2x hız ayarı |
| Zaman modeli B (A + otomatik akış) | Oyuncu iş yapmıyorsa saat 1x / 2x akar | Yok |
| İnşaat saati A (kapalı) | İnşaat yalnız kuyrukta; günün saatinden düşmez | Başlatma, taşıma, sökme saat değerleri |
| İnşaat saati B (açık) | Başlatma, taşıma, sökme günden saat düşer; denge testi saat düşümüyle yapılır | Yok |
| Ana menü B (yalnız Başla) / açılış sahnesi yok | Bilgi ve kaynaklar ekranı oyunda olmaz | Menü alt kartları; Bilgi ve kaynaklar yine Faz 7'deki tek sayfada |
| Mini harita: olmasın | Harita göstergesi yok | Harita açıklaması (dolu, kesikli, gri, yerleştirilemez) |
| Yönlendirme A (kapalı) | "Sıradaki işler" listesi yok | Yönlendirme metinleri |

© 2026 Said Bilal Darıyemez · Tüm hakları saklıdır
