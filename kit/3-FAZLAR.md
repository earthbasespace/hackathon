# 3 · Fazlar

> Sitedeki yol haritasıyla aynıdır. Fazlar **gün değil, çalışma aşamasıdır**; takım hızına göre
> bir fazda birkaç saat ya da bir gün geçirebilir. Faz eklenebilir ya da çıkarılabilir; bunu
> karar günlüğüne yaz.
>
> Her fazın sonunda: tarayıcıda dene → "bitti sayılır" maddelerini kontrol et → fazın sonundaki
> **"Faz bitti"** adımlarını uygula → siteden fazı işaretle.

> **Kit güncellendi:** Faz 2'de yapı listesi seviyeli (zorunlu 24 / üst 35); yeni kartlar: açılma günü,
> yapım süresi, adet sınırı, yön ve sökme, aşınma. Faz 0 maliyeti kapsama göre 10–50 dolar.
> Faz 0–2 videoları eski listeyi gösterir; çelişkide bu kit geçerlidir.

Tripo komutları sürüme göre değişebilir. Kaynak: Tripo CLI resmî belgesi
(https://developers.tripo3d.com/en/docs/cli.md). Kitteki komutla resmî belge ya da
`tripo docs --llm` çıktısı çelişirse **resmî belge geçerlidir**; Claude Code komutu kendisi doğrular.

---

## Faz 0 · Kurulum
**Amaç:** Araçlar çalışsın, bir kez bile bozulmasın.
**Zaten yapıldı (video 1):** Claude Desktop ve Claude Code kurulumu.
**Yapılacaklar**
1. GitHub hesabı aç (ücretsiz). Tripo hesabını **tripo3d.ai**'den aç (ücretsiz). Model üretimi komut satırı (API) kredisiyle yapılır; Tripo Developer sayfasından yüklenir. Tripo kredisi kapsama göre (tahmin): en az 10 dolar (zorunlu 24, standart doku), önerilen 35 dolar (zorunlu 24, akademik detay), üst seviye 50 dolar; astronotlar için +2 ile +6 dolar. Takım başına bir kişi yükler; fiyatı Tripo fiyat sayfasından doğrula. Web üyeliğinin kredisi bu işe geçmez.
2. Claude **Project** oluştur ve 5 kit dosyasını Project'in **dosya (knowledge) bölümüne** ekle; sohbete değil (bkz. 1-DANISMAN-TALIMATI.md).
3. Boş bir proje klasörü aç, Code'da seç, aynı 5 dosyayı klasöre olduğu gibi sürükle. Claude sohbetin verdiği başlangıç promptunu Code'a ver. Dosyaları düzenlemeyi Code yapar (`5-CLAUDE.md` → kökte `CLAUDE.md`, diğerleri → `kit/`).
4. **Eksik programları Claude Code kendisi kurar** (Node.js 20+, Git, GitHub CLI; Windows'ta `winget` ile). Python gerekmez. Kurulumdan sonra Claude Desktop'ı kapatıp yeniden aç, Code aynı klasörde devam eder.
5. **Tripo CLI'yi kur** ve test et (Claude Code yapar):
   - Kurulum: `npm install -g tripo-cli` (Node.js 20+ gerekir).
   - **Hesap bölgesini sor, tahmin etme:** "Tripo hesabın hangi sitede?" Uluslararası (tripo3d.ai) ise `--region ov`, Çin hesabıysa `--region cn`. Öğrencilerin çoğu uluslararasıdır; bunu da söyle.
   - **Giriş tarayıcıdan yapılır:** Claude Code `tripo login --region ov` (ya da `cn`) çalıştırır. Terminaldeki doğrulama adresini ve tek kullanımlık kodu öğrenciye gösterir. Öğrenci tarayıcıda kodu karşılaştırıp izin verir. Komut çalışmaya devam ederken Claude Code bekler; komutu kesmez. Giriş olmazsa `tripo login` yeniden çalıştırılır.
   - **Anahtar sorulmaz, istenmez.** Anahtarla giriş (`tripo login --key ...`) yalnızca tarayıcı girişi çalışmazsa yedek yöntemdir; o durumda da anahtarı öğrenci kendi terminaline yazar, anahtar sohbete yazılmaz.
   - Test: `tripo doctor` ve `tripo balance`. Kredinin sıfır olması **kurulum hatası değildir**, ama Faz 0'ın bitmesi için API kredisi yüklenmiş olmalı (madde 1). Kredi miktarını karar günlüğüne not et.
   - **Windows:** PowerShell `tripo` komutunu engellerse `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (yönetici gerekmez), sonra terminali yeniden aç; ya da Komut İstemi (cmd.exe) kullan.
6. Vite + three.js ile boş bir sahne aç (küp dönsün yeter).
**Bilgisayar işleri:** A/B seçeneği sunulur (Claude Code yapsın mı, ben mi yapayım).
**Bitti sayılır:** Boş sahne tarayıcıda açılıyor · `tripo doctor` ve `tripo balance` çalışıyor · `tripo balance` sıfırdan büyük kredi gösteriyor · kit dosyaları klasörde · CLAUDE.md kökte.
**Sohbete getir:** `tripo doctor` ve `tripo balance` çıktısının ekran görüntüsü (ekranda hesap bilgisi varsa kapat).

## Faz 1 · Anlama ve araştırma
**Amaç:** Görevi ve veriyi anlamak.
**Yapılacaklar:** Görevi oku. `4-VERI-KAYNAKLARI.md`'den en az 3 kaynak seç, her biri için "oyunda neye dönüşür" notu yaz.
**Karar kartları:** Bölge (Ay kutbu / Mars ovası / diğer), kısa hikâye, kaynak seçimi.
**Bitti sayılır:** 1 sayfalık araştırma özeti yazıldı (Code `kit/` dışında `arastirma.md`'ye yazar) · en az 3 kaynak listelendi · bölge seçildi · karar günlüğüne işlendi.

> **Faz bitti, şimdi ne yapacaksın?**
> (Bu adımları Claude sohbetin de sana söyleyecek. Söylemezse bu listeyi kendin uygula.)
> 1. Fazın çıktısını Claude sohbete göster. Bitti derse verdiği promptu Claude Code'a yapıştır.
> 2. Claude Code devir notunu günceller ve kopyalar.
> 3. Claude sohbette yeni sohbet aç: "Faz 2'ye başlıyoruz." yaz, Ctrl+V yap.
> 4. Claude Code'da yeni oturum aç, aynı proje klasörünü seç. İlk mesaj: "Faz 2'ye başlıyoruz. devir-notu.md dosyasını oku."
>
> Neden? Uzun sohbetler yavaşlar ve karışır. Not dosyası sayesinde hiçbir şey kaybolmaz.

## Faz 2 · Planlama
**Amaç:** Kuralları ve yerleşimi çizmek.
**Karar kartları (sırayla):** seviye (zorunlu 24 / üst 35, öneri zorunlu 24) · simülasyon süresi (7/10/14 gün, öneri 10; zorluk ayarıdır, her sürede zorunlu 24 sığmalı) · mürettebat (1–4 kişi, öneri 4) · yapı listesi (bkz. 2-GOREV-VE-CEKIRDEK.md §4) · bağlanma, komşuluk ve mesafe tablosu · başarı formülü ve kaybetme koşulu · tek gösterge paneli taslağı.
**Zaman, sınır ve yerleşim kartları** (öneriler `2-GOREV-VE-CEKIRDEK.md` §5'te; hepsi Oyun değeri):
- **Açılma günü:** her yapı hangi gün açılır. Önerilen: kitteki 1–4. gün tablosu.
- **Yapım süresi ve kapasite:** 2 saat – 3 gün; aynı anda en fazla 2 inşaat (önerilen). Üst seviyede ekskavatör ve dozer her biri +1; ikisi birlikte en çok 4 inşaat.
- **Adet sınırı:** koridor ve yol sınırsız; iniş alanı, merkez yapı, revir 1; bazıları 1–2.
- **Yön ve sökme:** 90 derece döner, taşınır, sökülür; sökünce bir kısmı geri gelir.
- **Depolama · gece-gündüz · yerleştirilemez alan:** zorunlu 24'te ayrı kartlarla sorulur.
- **Aşınma ve bakım:** yalnızca üst seviyede, isteğe bağlı. Önerilen: kapalı.
**Not:** Gerçek veriden gelen kuralı ve takımın uydurduğu oyun kuralını ayrı sütunlarda yaz.
**Ek karar kartları (isteğe bağlı; "Önerilen" işaretli, kendi seçeneğini yazabilirsin):**
- **Olaylar:** güneş patlaması / toz fırtınası / ikisi / hiçbiri. Önerilen: güneş patlaması. Ay seçildiyse "uzun gece" de olur.
  Güneş patlaması radyasyon getirir (korumalı modülde az etki); toz fırtınası güç üretimini düşürür; her olaydan önce geri sayımlı ön uyarı.
- **Kütle bütçesi:** kapalı (önerilen) / açık, hazır değerlerle / açık, kendi değerlerimizle. Açıksa her modülün ağırlığı ve toplam sınırı olur.
**Moral kuralı:** uyku / özel alan, egzersiz ve hijyen modülleri varsa moral her gün artar, yoksa düşer. Moral düşünce modüllerin verimi düşer.
**Bitti sayılır:** Kural tablosu (`kurallar.md`) ve ekran taslağı hazır · takım onayladı · kararlar günlükte.

> **Faz bitti, şimdi ne yapacaksın?**
> (Bu adımları Claude sohbetin de sana söyleyecek. Söylemezse bu listeyi kendin uygula.)
> 1. Fazın çıktısını Claude sohbete göster. Bitti derse verdiği promptu Claude Code'a yapıştır.
> 2. Claude Code devir notunu günceller ve kopyalar.
> 3. Claude sohbette yeni sohbet aç: "Faz 3'e başlıyoruz." yaz, Ctrl+V yap.
> 4. Claude Code'da yeni oturum aç, aynı proje klasörünü seç. İlk mesaj: "Faz 3'e başlıyoruz. devir-notu.md dosyasını oku."
>
> Neden? Uzun sohbetler yavaşlar ve karışır. Not dosyası sayesinde hiçbir şey kaybolmaz.

## Faz 3 · Varlıklar (3D modeller)
**Amaç:** Kendi tasarladığınız modülleri 3D modele çevirmek.
**Başlangıçta:** `tripo doctor` ve `tripo balance` tekrar çalıştır.
**Önemli:** Üssün tamamı tek görselle Tripo'ya verilmez. Her yapı ayrı ayrı, sırayla üretilir. Seçilen seviyedeki **yapıların hepsi** (zorunlu 24 ya da üst 35) ve **her astronot ayrı model** (mürettebat sayısı kadar) Tripo ile üretilir; oyuncu simülasyonda istediğini ekler.

**Adım adım (kim ne sorar, kim ne yapar)**
1. **Yapı listesi (Claude sohbet sorar).** Claude sohbet Faz 2'de seçilen seviyeyi ve listeyi kartla onaylatır (bkz. 2-GOREV-VE-CEKIRDEK.md §4). Liste karar günlüğüne işlenir.
2. **Görsel promptu (Claude sohbet verir).** Sıradaki yapı için Claude sohbet aşağıdaki kalıpla bir görsel promptu yazar. Takım olduğu gibi kullanır ya da düzenler.
3. **Görseli üret (takım yapar).** Takım promptu görsel üretim aracına (Flow; isteyen Gemini) verir ve çıkan görseli Claude Code'a verir. Kendi çizdikleri bir eskiz de olur (kara kalem, boyalı kalem). Claude Code görseli `eskizler/` içine kendisi kaydeder.
4. **Görseli incele (Claude Code yapar).** Claude Code görsele bakar ve sade bir cümleyle söyler: modele çevrilmeye uygun mu, akademik seviyeye uygun detay var mı? Model çok basit kalacaksa daha çok detay isteyen yeni bir prompt önerir; takım yeni görseli üretir ve 3. adıma dönülür.
5. **Modele çevir (Claude Code yapar).** Tripo CLI **görselden model üretmeyi** destekler (örneğin `tripo make eskizler/sera.png`); Code komutun güncel biçimini `tripo docs --topic commands/make` ile doğrular. Önce `--dry-run` ile kredi tahmini alır, takıma söyler ve onay ister. Onay gelince modeli üretir, GLB olarak **kendisi** `varliklar/` içine koyar; takımdan dosyayı elle indirip sürüklemesini istemez. Poligonu yaklaşık **25 bin üçgen** civarında tutar (tarayıcı yavaşlamasın). **İpucu:** önce standart doku; HD doku yalnızca son modellerde (Code seçeneğin güncel adını `tripo docs` ile doğrular). Modeli tarayıcıda takıma gösterir.
6. **Kaydet, sıradakine geç (Claude Code yapar).** Her dosyayı `varliklar/KAYITLAR.md` içine yazar: ad, nasıl üretildi, tarih, görsel ve prompt. Sonra sıradaki modül için 2. adıma dönülür. Her modülde önce tek model denenir.
7. **Birleştir (Claude Code yapar).** Tüm modüller bitince hepsini three.js sahnesinde bir araya getirir.

**Örnek prompt kalıbı:**
```
Tek bir [YAPI], izometrik görünüm, [ŞEKİL], mat beyaz-gri metal, işlevini gösteren 3-4 detay ([DETAY]),
düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

| Yapı | Şekil ve detay |
|---|---|
| Reaktör | Dikey silindir, üstte radyatör kanatları, taban tankları |
| Elektrik rölesi | Kısa direk, alıcı çanak, taban plakası |
| Batarya | 3-4 hücre, ısı kanatları, bağlantı rafı |
| Menzil genişletici | Uzun ince kule, ışık başlığı, anten, üç ayaklı taban |
| Uyku alanı | Yuvarlak kapsül, yuvarlak pencereler |
| Sera | Camlı çerçeve, bitki yatakları |
| Mutfak ve gıda deposu | Uzun konteyner, rampa |
| Hijyen ve egzersiz | Kutu gövde, borular, yan kapı |
| Koridor | Silindirik tünel, düz / köşe / T parça, halka flanş |
| Hava kilidi | Kısa silindir, çift kapı, basınç kolu |
| Revir | Beyaz kapsül, geniş kapı, tıbbi cihaz rafı |
| İniş alanı | Yuvarlak platform, merkez halka, rampa |
| Rover garajı | Kavisli hangar, açılır rampa |
| Araç park | Açık platform, şarj direkleri, çizgili yuvalar |
| Yol | Düz ve köşe parça, kenar işaretleri |
| Kargo deposu | Konteyner yığını, kafes raf |
| Sıvı deposu | Yalıtımlı tank, borular, vana |
| Su geri kazanım | Tank sırası, borular, platform |
| Su rafinerisi | Eritme kazanı, ısıtıcı, boru, toplama tankı |
| Merkez yapı | Yuvarlak düğüm, 4-6 koridor ağzı, anten |
| Soğutma | Katlanır radyatör panelleri, borular, gömülü ısı kanalı |
| Radyasyon sığınağı | Kalın gövde, rampa |
| Bilim istasyonu | Sekizgen taban, çanak anten, kol |
| Yaşam desteği | Kutu gövde, mavi silindir tanklar |
| Maden sahası | Çukur, sondaj kulesi, konveyör, cevher yığını |
| Kargo iniş aracı | Geniş gövde, bacaklar, kargo kapısı |
| Sensör dizisi | Üç ayaklı çanak, direk dizisi |
| Buggy | Açık 4 tekerlekli şasi |
| Keşif rover | 6 tekerlek, anten, kamera direği |
| Dozer | Palet, ön bıçak |
| Forklift | Palet, çatal, kabin |
| Mobil 3D yazıcı | Tekerlekli taban, robot kol |
| Tarayıcı | Küçük araç, çanak |
| Ekskavatör | Palet, mafsallı kol, kepçe |
| Kamyon | Büyük kasa, 6 tekerlek |
| Astronot | Uzay giysisi, kask, sırt çantası |
| Regolit kaya (ek) | Düzensiz gri kaya, pürüzlü yüzey; küçük ve büyük iki boy |
| Güneş paneli direği (ek) | Uzun dikey direk, üstte eğik panel, taban plakası |
| İletişim anteni (ek) | Kafes direk, çanak anten, taban plakası |

**Kredi (tahmin):** en az 10 dolar (zorunlu 24, standart doku) · önerilen 35 dolar (zorunlu 24, akademik detay) · üst seviye 50 dolar · astronotlar +2 ile +6 dolar.
Varsayım: 1 kredi yaklaşık 0,01 dolar; standart model 30, detaylı 110 kredi; %25 yeniden deneme payı. Tripo fiyat sayfasından doğrula. Takım başına bir kişi yükler. Takım bir sınır seçer; Code bunu karar günlüğüne yazar ve sınırı aşmaz.
**Yedek plan:** Model beklenen gibi çıkmazsa nedenini söyle (şekil, detay, malzeme) ve yeni promptla yeniden üret. O sırada sahnede geçici basit blok (küp, silindir) durabilir, ama sonunda seçilen seviyedeki yapıların hepsi tamamlanır.
**Karar kartları:** seviye (zorunlu 24 / üst 35) · detay (standart / akademik, önerilen akademik) · stil (gerçekçi / stilize) · ek modeller (isteğe bağlı).
**Astronotlar:** mürettebat sayısı kadar, her biri ayrı model; diğer modellerle birlikte Tripo ile üretilir.
**Not:** Statik modüller için rig ve animasyon gerekmez. Tripo yürünebilir iç mekân üretmez; iç mekân plan ve alan mantığıyla kodda çözülür.
**Bitti sayılır:** Zorunlu 24 yapı (üst seviyede 35) GLB olarak üretildi ve three.js sahnesinde görünüyor · mürettebat modelleri üretildi · kayıt dosyası dolu · harcanan kredi not edildi.

> **Faz bitti, şimdi ne yapacaksın?**
> (Bu adımları Claude sohbetin de sana söyleyecek. Söylemezse bu listeyi kendin uygula.)
> 1. Fazın çıktısını Claude sohbete göster. Bitti derse verdiği promptu Claude Code'a yapıştır.
> 2. Claude Code devir notunu günceller ve kopyalar.
> 3. Claude sohbette yeni sohbet aç: "Faz 4'e başlıyoruz." yaz, Ctrl+V yap.
> 4. Claude Code'da yeni oturum aç, aynı proje klasörünü seç. İlk mesaj: "Faz 4'e başlıyoruz. devir-notu.md dosyasını oku."
>
> Neden? Uzun sohbetler yavaşlar ve karışır. Not dosyası sayesinde hiçbir şey kaybolmaz.

## Faz 4 · Çekirdek
**Amaç:** Simülasyon mantığı.
**Başlarken (kontrol):** Seviye, mürettebat, olay, kütle bütçesi, açılma günü, yapım süresi, adet sınırı, yön ve sökme, aşınma ya da astronot kararı günlükte yoksa önce sor, `karar-gunlugu.md`'ye yaz. Astronot modeli eksikse o an üretilir.
**Yapılacaklar:** Modül yerleştirme (ızgara, yeşil/kırmızı önizleme, "önce → sonra" etkisi) · koridor / hava kilidiyle bağlanma kontrolü · komşuluk, mesafe ve bölge çarpanları · günlük kaynak dengesi · zaman ilerlemesi (duraklat / 1x / 2x) · başarı yüzdesi · başarısızlıkta kısa rapor ve "tekrar dene".
**Ek (yeni kartlara göre):**
- "Gün geçir" modu: tur tabanlı; duraklat / 1x / 2x'in yerine değil, yanına gelir.
- Moral 0–100: Yaşam grubunda tek gösterge (3 grup sınırı aynı kalır).
- Seçilen olaylar geri sayımlı ön uyarıyla gelir; etkilenecek modüller önceden bilinir.
- İkmal: iniş alanı varsa belli bir günde ikmal gelir.
- Bilim puanı: bilim istasyonu ve rover garajı üretir; Görev grubuna girer.
- Kütle bütçesi açıksa toplam ağırlık sınırı kontrol edilir.
- Açılma günü, inşaat kuyruğu (aynı anda en fazla 2), adet sınırı, döndür / taşı / sök: Faz 2 kartlarına göre.
- **Denge testi:** seçilen süre (7 / 10 / 14 gün) içinde zorunlu 24 yapının hepsi açılıp kurulabiliyor mu?
**Karar kartları:** denge sayıları.
**Bitti sayılır:** Yerleşim değişince sayılar değişiyor · bağlantısız yapı gri ve çalışmıyor · seçilen sürede kazanma/kaybetme durumu var · seçilen olaylar ön uyarıyla geliyor · seçilen sürede zorunlu 24 yapı sığıyor.

> **Faz bitti, şimdi ne yapacaksın?**
> (Bu adımları Claude sohbetin de sana söyleyecek. Söylemezse bu listeyi kendin uygula.)
> 1. Fazın çıktısını Claude sohbete göster. Bitti derse verdiği promptu Claude Code'a yapıştır.
> 2. Claude Code devir notunu günceller ve kopyalar.
> 3. Claude sohbette yeni sohbet aç: "Faz 5'e başlıyoruz." yaz, Ctrl+V yap.
> 4. Claude Code'da yeni oturum aç, aynı proje klasörünü seç. İlk mesaj: "Faz 5'e başlıyoruz. devir-notu.md dosyasını oku."
>
> Neden? Uzun sohbetler yavaşlar ve karışır. Not dosyası sayesinde hiçbir şey kaybolmaz.

## Faz 5 · Arayüz
**Amaç:** Tek ekranda okunabilir gösterge paneli.
**Yapılacaklar:** En fazla 3 gösterge grubu (Yaşam, Enerji, Görev), her göstergede bar + sayı + ± · kaynak %20 altına inince kırmızı yanıp sönme · modül üstünde verim yüzdesi ve uyarı ikonu · başarı yüzdesi sürekli görünür · harita yalnızca işe yarıyorsa · kütüphane/bilgi bölümünde kaynaklı bilgi.
**Ek (yeni kartlara göre):**
- Ekranda sürekli: "Mürettebat: N · Gün X/Y"; "Gün geçir" düğmesi ve moral göstergesi.
- Olay uyarı şeridi: geri sayımlı; üstüne gelince etkilenecek modüller listelenir, olayda ekran rengi hafifçe değişir.
- Yerleştirme önizlemesi: geçerli kare yeşil, geçersiz kırmızı taralı; koridora bağlı olmayan modülde uyarı.
- Kaynak panelinde her satırda +/− net akış; tıklayınca üretim / tüketim kırılımı.
- Bölge kartında tehdit ve kaynak için 4 kademeli çubuk. İsteğe bağlı: "Mevcut hedef" kartı.
**Karar kartları:** gösterge seçimi, uyarı dili, renkler.
**Bitti sayılır:** Açıklama olmadan yeni biri durumu okuyabiliyor.

> **Faz bitti, şimdi ne yapacaksın?**
> (Bu adımları Claude sohbetin de sana söyleyecek. Söylemezse bu listeyi kendin uygula.)
> 1. Fazın çıktısını Claude sohbete göster. Bitti derse verdiği promptu Claude Code'a yapıştır.
> 2. Claude Code devir notunu günceller ve kopyalar.
> 3. Claude sohbette yeni sohbet aç: "Faz 6'ya başlıyoruz." yaz, Ctrl+V yap.
> 4. Claude Code'da yeni oturum aç, aynı proje klasörünü seç. İlk mesaj: "Faz 6'ya başlıyoruz. devir-notu.md dosyasını oku."
>
> Neden? Uzun sohbetler yavaşlar ve karışır. Not dosyası sayesinde hiçbir şey kaybolmaz.

## Faz 6 · Test ve cila
**Amaç:** Hatasız ve anlaşılır uygulama.
**Yapılacaklar:** Takım dışından 2 kişiye dene · hataları listele · dengeyi ayarla · telefonda ve bilgisayarda dene · donma var mı bak · seçilen olayları tek tek test et.
**Bitti sayılır:** Test notları yazıldı, belirlenen hatalar giderildi.

> **Faz bitti, şimdi ne yapacaksın?**
> (Bu adımları Claude sohbetin de sana söyleyecek. Söylemezse bu listeyi kendin uygula.)
> 1. Fazın çıktısını Claude sohbete göster. Bitti derse verdiği promptu Claude Code'a yapıştır.
> 2. Claude Code devir notunu günceller ve kopyalar.
> 3. Claude sohbette yeni sohbet aç: "Faz 7'ye başlıyoruz." yaz, Ctrl+V yap.
> 4. Claude Code'da yeni oturum aç, aynı proje klasörünü seç. İlk mesaj: "Faz 7'ye başlıyoruz. devir-notu.md dosyasını oku."
>
> Neden? Uzun sohbetler yavaşlar ve karışır. Not dosyası sayesinde hiçbir şey kaybolmaz.

## Faz 7 · Yayın ve sunum
**Amaç:** Paylaşmak.
**Son gün kuralı:** yeni özellik yok; yalnızca cila ve anlatı.
**Yapılacaklar:** GitHub Pages'e yayınla (Claude Code `gh` ile yapar; giriş için `gh auth login`) · internet olmadan çalışan yedek demo (veri gömülü) ve 60 saniyelik ekran kaydı · tek sayfa "hangi veriyi neden kullandık" · kısa sunum (canlı oyunla) · karar günlüğünü ve kaynak kayıtlarını ekle.
**Bitti sayılır:** Herkesin açabileceği bağlantı çalışıyor · yedek demo ve ekran kaydı hazır · veri sayfası ve sunum hazır.

> **Çalışma bitti, şimdi ne yapacaksın?**
> 1. Claude Code'a "devir-notu.md dosyasını güncelle" de.
> 2. Sıradaki faz yok; yeni sohbet ya da yeni Claude Code oturumu açmana gerek yok.
> 3. Teslim adımlarına bak (2-GOREV-VE-CEKIRDEK.md, "Teslim").

© 2026 Said Bilal Darıyemez · Tüm hakları saklıdır
