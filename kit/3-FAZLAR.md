# 3 · Fazlar

> Sitedeki yol haritasıyla aynıdır. Fazlar **gün değil, çalışma aşamasıdır**; takım hızına göre
> bir fazda birkaç saat ya da bir gün geçirebilir. Faz eklenebilir ya da çıkarılabilir; bunu
> karar günlüğüne yaz.
>
> Her fazın sonunda: tarayıcıda dene → "bitti sayılır" maddelerini kontrol et → fazın sonundaki
> **"Faz bitti"** adımlarını uygula → siteden fazı işaretle.

> **Kit güncellendi:** Faz 2'de yapı listesi seviyeli (zorunlu 24 / üst 35); yeni kartlar: açılma günü,
> yapım süresi, adet sınırı, sökme, taşıma, yön, aşınma. Faz 0 maliyeti kapsama göre 20–50 dolar.
> Faz 0–2 videoları eski listeyi gösterir; çelişkide bu kit geçerlidir.
>
> **Not:** Kit Faz 5'ten sonra tekrar güncellendi: yeni karar kartları (zaman, görev, astronot, arazi, menü, kaynaklar), her faza serbest kart. Faz 0-5 videoları önceki kartları gösterir; eksikler her fazın altında ek video, kararlar tek 'Güncelleme videosu'nda. Çelişkide bu kit geçerlidir.

Tripo komutları sürüme göre değişebilir. Kaynak: Tripo CLI resmî belgesi
(https://developers.tripo3d.com/en/docs/cli.md). Kitteki komutla resmî belge ya da
`tripo docs --llm` çıktısı çelişirse **resmî belge geçerlidir**; Claude Code komutu kendisi doğrular.

---

## Faz 0 · Kurulum
**Amaç:** Araçlar çalışsın, bir kez bile bozulmasın.
**Zaten yapıldı (video 1):** Claude Desktop ve Claude Code kurulumu.
**Yapılacaklar**
1. GitHub hesabı aç (ücretsiz). Tripo hesabını **tripo3d.ai**'den aç (ücretsiz). Model üretimi komut satırı (API) kredisiyle yapılır; Tripo Developer sayfasından yüklenir. Tripo kredisi kapsama göre (tahmin): en az 20 dolar (zorunlu 24, gereksinim), önerilen 30 dolar, üst seviye 50 dolar; astronotlar için +2 ile +6 dolar (1 kredi yaklaşık 0,01 dolar; ilk modelde `--dry-run` gerçek krediyi gösterir). Takım başına bir kişi yükler; fiyatı Tripo fiyat sayfasından doğrula. Web üyeliğinin kredisi bu işe geçmez.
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
**Ek kartlar (kit güncellemesi):**
- **Hangi gezegen?** A Ay (önerilen) / B Mars / C İkisi. İkisi daha çok iş ve kredi ister: her gezegen için ayrı bölge, olay ve veri.
- **Kaç bölge?** A 1 bölge / B 3–4 bölge (önerilen). Oyun hangi bölgede başlar, onu da seç. Örnek türler: krater kenarı, kalıcı gölge, dağ/sırt, eğimli arazi, düz ova.
- **Veri nereden gelsin?** A NASA + TUA (önerilen) / B A + doğrulanabilir bilinen kaynaklar (ESA, JAXA, CSA, USGS Astrogeology, LRO/LROC, NASA Moon Trek, TÜBİTAK Uzay, hakemli yayınlar) / C Space Apps kaynak sayfalarından seç. C için: kaynağı aç, adres çubuğundaki bağlantıyı kopyala, sohbete yapıştır. Veri kopya olarak saklanır (kaynak, bağlantı, tarih, lisans); verisi olmayan sayı "Oyun" rozetiyle çıkar.
- Arazi ilkesi: yalnızca NASA'nın geçmiş ya da planlanan iniş ve görev noktaları ya da NASA'nın yayımladığı aday bölgeler; uydurma arazi yok (hocanın şartı).
- Bölgeleri karşılaştırma ölçütleri (TÜBİTAK Uzay'ın iniş öncesi süzgeçleri gibi): eğim/topografya, güneş açısı/aydınlanma, buz olasılığı, iri kaya sayısı, düz alan. En fazla 5 sayı, kaynak adıyla; doğrulanamayan sayı yok.
- Faktör grupları: yaşamsal (oksijen, su, gıda, enerji), çevresel (güneş/gece, toz, radyasyon fırtınası, kalkan), yapısal (bağlanma, mesafe, komşuluk). Her gruptan en az bir veri.
- Kapalı döngü ilkesi: bir kaynağın üretimi başka bir kaynağa bağlıdır (oksijen sudan elektrolizle, su buzlu regolitten).
- Her verinin oyunda nerede kullanıldığı karar günlüğüne yazılır ve "Faz bitti" adımında kontrol edilir.
**Serbest kart:** Bu fazda kartlarda sunulmayan, değiştirmek istediğin bir şey var mı? (yoksa 'yok' yaz)
**Bitti sayılır:** 1 sayfalık araştırma özeti yazıldı (Code `kit/` dışında `arastirma.md`'ye yazar) · en az 3 kaynak listelendi · bölge seçildi · karar günlüğüne işlendi · gezegen, bölge(ler), arazi ölçütü ve kaynak listesi karar günlüğünde.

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
**Karar kartları (sırayla):** seviye (zorunlu 24 / üst 35, öneri zorunlu 24) · simülasyon süresi (10 gün zor, 14 gün rahat; öneri 10; iki sürede de zorunlu 24 sığmalı) · mürettebat (1–4 kişi, öneri 4) · yapı listesi (bkz. 2-GOREV-VE-CEKIRDEK.md §4) · bağlanma, komşuluk ve mesafe tablosu · başarı formülü ve kaybetme koşulu · tek gösterge paneli taslağı.
**Zaman, sınır ve yerleşim kartları** (öneriler `2-GOREV-VE-CEKIRDEK.md` §5'te; hepsi Oyun değeri):
- **Açılma günü:** her yapı hangi gün açılır. Önerilen: kitteki 1–6. gün tablosu.
- **Yapım süresi ve kapasite:** 2 saat – 2 gün (bir tur = 1 gün = 24 saat); aynı anda en fazla 2 inşaat (önerilen). Üst seviyede ekskavatör ve dozer her biri +1; ikisi birlikte en çok 4 inşaat.
- **Adet sınırı:** koridor ve yol sınırsız; iniş alanı, merkez yapı, revir 1; bazıları 1–2.
- **Sökme:** yapım süresinin dörtte biri (önerilen). Yeniden kurmak için malzemenin yarısı yeter (%50 geri gelir).
- **Taşıma:** yapım süresinin yarısı (önerilen). **Yön:** 90 derece döner, süre almaz.
- **Yapı tamamlama ağırlığı:** başarı formülünde %30 (önerilen; kurulan / 24 × %30).
- **Depolama · gece-gündüz · yerleştirilemez alan:** zorunlu 24'te ayrı kartlarla sorulur.
- **Aşınma ve bakım:** yalnızca üst seviyede, isteğe bağlı. Önerilen: kapalı.
**Not:** Gerçek veriden gelen kuralı ve takımın uydurduğu oyun kuralını ayrı sütunlarda yaz.
**Ek karar kartları (isteğe bağlı; "Önerilen" işaretli, kendi seçeneğini yazabilirsin):**
- **Olaylar:** güneş patlaması / toz fırtınası / ikisi / hiçbiri. Önerilen: güneş patlaması. Ay seçildiyse "uzun gece" de olur.
  Güneş patlaması radyasyon getirir (korumalı modülde az etki); toz fırtınası güç üretimini düşürür; her olaydan önce geri sayımlı ön uyarı.
- **Kütle bütçesi:** kapalı (önerilen) / açık, hazır değerlerle / açık, kendi değerlerimizle. Açıksa her modülün ağırlığı ve toplam sınırı olur.
**Moral kuralı:** uyku / özel alan, egzersiz ve hijyen modülleri varsa moral her gün artar, yoksa düşer. Moral düşünce modüllerin verimi düşer.
**Ek kartlar (kit güncellemesi):**
- **Zaman nasıl işlesin?** A Yalnız saat harcama + "Günü bitir" düğmesi (önerilen) / B A + isteğe bağlı otomatik akış (1x / 2x). Gün 24 saattir; her iş saat harcar, zaman kendi kendine akmaz.
- **İnşaat günden saat harcasın mı?** A Kapalı: yalnız kuyruk / B Açık: başlatma, taşıma, sökme saat harcar (önerilen). Açıksa küçük 1, orta 2, büyük 4 saat (Oyun). Yapım kuyrukta sürer; denge testi geçerli.
- **Gün sonu sorusu ne zaman gelsin?** A Kalan saat 2 ve altı / B Önemli işler bitince (eşik Oyun, örnek %80) / C İkisi (önerilen). Metin: "Kalan N saat: isteğe bağlı iş yap ya da günü bitir." Yapacak iş yoksa yalnız "Günü bitir". Örnek: oksijen %80.
- **Görev sistemi olsun mu?** A Yok / B Yapı eylemleri (sera topla/temizle, bilim ölçüm, yaşam desteği oksijen; saat ve güç harcar, astronot yürümez) (önerilen) / C Astronotlu: astronot yapıya yürür, yürüme süresi saatten düşer; tur tabanlı. C isteğe bağlıdır: hocanın 3 Aralık taslağında "gerçek zamanlı yürüyen karakter yok" yazıyor.
- **Hangi görev türleri? (B ya da C seçildiyse)** A Sera toplama / B Sera temizleme / C Yüzey / güneş sistemi inceleme (bilim puanı) / D Veri toplama. 3 tür öner. Saat, güç ve kazanç Oyun değeridir.
- **Astronotun adı olsun mu? (yalnız astronotlu modelde)** A Adını öğrenci koyar (önerilen) / B İsimsiz. Boş bırakılabilir.
- **Hangi faktörler oyuna girsin?** A Her gruptan en az bir faktör, 2–3 kapalı döngü zinciri (önerilen) / B Kendi listemiz. Gruplar: yaşamsal, çevresel, yapısal (bkz. Faz 1).
- kurallar.md'ye "karar bağımlılıkları" satırı eklenir: hangi seçim hangi kartı atlattı (bkz. 2-GOREV-VE-CEKIRDEK.md §12).
**Serbest kart:** Bu fazda kartlarda sunulmayan, değiştirmek istediğin bir şey var mı? (yoksa 'yok' yaz)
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
2. **Görsel promptu (Claude sohbet verir).** Sıradaki yapının aşağıdaki hazır promptunu kutucuk içinde, üstündeki açıklamayla verir. Takım olduğu gibi kullanır ya da düzenler.
3. **Görseli üret (takım yapar).** Takım promptu görsel üretim aracına (Flow; isteyen Gemini) verir ve çıkan görseli Claude Code'a verir. Kendi çizdikleri bir eskiz de olur (kara kalem, boyalı kalem). Claude Code görseli `eskizler/` içine kendisi kaydeder.
4. **Görseli incele (Claude Code yapar).** Claude Code görsele bakar ve sade bir cümleyle söyler: modele çevrilmeye uygun mu, akademik seviyeye uygun detay var mı? Model çok basit kalacaksa daha çok detay isteyen yeni bir prompt önerir; takım yeni görseli üretir ve 3. adıma dönülür.
5. **Modele çevir (Claude Code yapar).** Tripo CLI **görselden model üretmeyi** destekler (örneğin `tripo make eskizler/sera.png`); Code komutun güncel biçimini `tripo docs --topic commands/make` ile doğrular. Önce `--dry-run` ile kredi tahmini alır, takıma söyler ve onay ister. Onay gelince modeli üretir, GLB olarak **kendisi** `varliklar/` içine koyar; takımdan dosyayı elle indirip sürüklemesini istemez. Poligonu yaklaşık **25 bin üçgen** civarında tutar (tarayıcı yavaşlamasın). **İpucu:** önce standart doku; HD doku yalnızca son modellerde (Code seçeneğin güncel adını `tripo docs` ile doğrular). Modeli tarayıcıda takıma gösterir.
6. **Kaydet, sıradakine geç (Claude Code yapar).** Her dosyayı `varliklar/KAYITLAR.md` içine yazar: ad, nasıl üretildi, tarih, görsel ve prompt. Sonra sıradaki modül için 2. adıma dönülür. Her modülde önce tek model denenir.
7. **Birleştir (Claude Code yapar).** Tüm modüller bitince hepsini three.js sahnesinde bir araya getirir.

**Prompt kalıbı:**
```
Tek bir [YAPI], izometrik görünüm, [ŞEKİL], mat beyaz-gri metal, işlevini gösteren 3-4 detay ([DETAY]),
düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Hazır promptlar** (39 adet; kalıp ve şekil listesinden doldurulmuş). Claude sohbet yalnızca bunları kullanır.

#### Güç

> Hazır promptları değiştirebilirsiniz. Daha özgün tasarımlar için araştırma yapın. Kendi modellemelerinizi kullanın. Eskizlerinizi de yükleyebilirsiniz.

**Reaktör**
```
Tek bir reaktör, izometrik görünüm, dikey silindir, mat beyaz-gri metal, işlevini gösteren 3-4 detay (üstte radyatör kanatları, taban tankları), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Elektrik rölesi**
```
Tek bir elektrik rölesi, izometrik görünüm, kısa direk, mat beyaz-gri metal, işlevini gösteren 3-4 detay (alıcı çanak, taban plakası), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Batarya**
```
Tek bir batarya, izometrik görünüm, 3-4 hücre, mat beyaz-gri metal, işlevini gösteren 3-4 detay (ısı kanatları, bağlantı rafı), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Menzil genişletici**
```
Tek bir menzil genişletici, izometrik görünüm, uzun ince kule, mat beyaz-gri metal, işlevini gösteren 3-4 detay (ışık başlığı, anten, üç ayaklı taban), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

#### Yaşam alanı

> Hazır promptları değiştirebilirsiniz. Daha özgün tasarımlar için araştırma yapın. Kendi modellemelerinizi kullanın. Eskizlerinizi de yükleyebilirsiniz.

**Uyku alanı**
```
Tek bir uyku alanı, izometrik görünüm, yuvarlak kapsül, mat beyaz-gri metal, işlevini gösteren 3-4 detay (yuvarlak pencereler), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Sera**
```
Tek bir sera, izometrik görünüm, camlı çerçeve, mat beyaz-gri metal, işlevini gösteren 3-4 detay (bitki yatakları), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Mutfak ve gıda deposu**
```
Tek bir mutfak ve gıda deposu, izometrik görünüm, uzun konteyner, mat beyaz-gri metal, işlevini gösteren 3-4 detay (rampa), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Hijyen ve egzersiz**
```
Tek bir hijyen ve egzersiz, izometrik görünüm, kutu gövde, mat beyaz-gri metal, işlevini gösteren 3-4 detay (borular, yan kapı), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Koridor**
```
Tek bir koridor, izometrik görünüm, silindirik tünel, mat beyaz-gri metal, işlevini gösteren 3-4 detay (düz / köşe / T parça, halka flanş), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Hava kilidi**
```
Tek bir hava kilidi, izometrik görünüm, kısa silindir, mat beyaz-gri metal, işlevini gösteren 3-4 detay (çift kapı, basınç kolu), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Revir**
```
Tek bir revir, izometrik görünüm, beyaz kapsül, mat beyaz-gri metal, işlevini gösteren 3-4 detay (geniş kapı, tıbbi cihaz rafı), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Yaşam desteği**
```
Tek bir yaşam desteği, izometrik görünüm, kutu gövde, mat beyaz-gri metal, işlevini gösteren 3-4 detay (mavi silindir tanklar), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

#### Lojistik

> Hazır promptları değiştirebilirsiniz. Daha özgün tasarımlar için araştırma yapın. Kendi modellemelerinizi kullanın. Eskizlerinizi de yükleyebilirsiniz.

**İniş alanı**
```
Tek bir iniş alanı, izometrik görünüm, yuvarlak platform, mat beyaz-gri metal, işlevini gösteren 3-4 detay (merkez halka, rampa), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Rover garajı**
```
Tek bir rover garajı, izometrik görünüm, kavisli hangar, mat beyaz-gri metal, işlevini gösteren 3-4 detay (açılır rampa), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Araç park**
```
Tek bir araç park, izometrik görünüm, açık platform, mat beyaz-gri metal, işlevini gösteren 3-4 detay (şarj direkleri, çizgili yuvalar), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Yol**
```
Tek bir yol, izometrik görünüm, düz ve köşe parça, mat beyaz-gri metal, işlevini gösteren 3-4 detay (kenar işaretleri), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Kargo deposu**
```
Tek bir kargo deposu, izometrik görünüm, konteyner yığını, mat beyaz-gri metal, işlevini gösteren 3-4 detay (kafes raf), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Sıvı deposu**
```
Tek bir sıvı deposu, izometrik görünüm, yalıtımlı tank, mat beyaz-gri metal, işlevini gösteren 3-4 detay (borular, vana), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Kargo iniş aracı**
```
Tek bir kargo iniş aracı, izometrik görünüm, geniş gövde, mat beyaz-gri metal, işlevini gösteren 3-4 detay (bacaklar, kargo kapısı), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

#### Sanayi

> Hazır promptları değiştirebilirsiniz. Daha özgün tasarımlar için araştırma yapın. Kendi modellemelerinizi kullanın. Eskizlerinizi de yükleyebilirsiniz.

**Su geri kazanım**
```
Tek bir su geri kazanım, izometrik görünüm, tank sırası, mat beyaz-gri metal, işlevini gösteren 3-4 detay (borular, platform), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Su rafinerisi**
```
Tek bir su rafinerisi, izometrik görünüm, eritme kazanı, mat beyaz-gri metal, işlevini gösteren 3-4 detay (ısıtıcı, boru, toplama tankı), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Merkez yapı**
```
Tek bir merkez yapı, izometrik görünüm, yuvarlak düğüm, mat beyaz-gri metal, işlevini gösteren 3-4 detay (4-6 koridor ağzı, anten), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Soğutma**
```
Tek bir soğutma, izometrik görünüm, katlanır radyatör panelleri, mat beyaz-gri metal, işlevini gösteren 3-4 detay (borular, gömülü ısı kanalı), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Maden sahası**
```
Tek bir maden sahası, izometrik görünüm, çukur, mat beyaz-gri metal, işlevini gösteren 3-4 detay (sondaj kulesi, konveyör, cevher yığını), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

#### Koruma ve bilim

> Hazır promptları değiştirebilirsiniz. Daha özgün tasarımlar için araştırma yapın. Kendi modellemelerinizi kullanın. Eskizlerinizi de yükleyebilirsiniz.

**Radyasyon sığınağı**
```
Tek bir radyasyon sığınağı, izometrik görünüm, kalın gövde, mat beyaz-gri metal, işlevini gösteren 3-4 detay (rampa), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Bilim istasyonu**
```
Tek bir bilim istasyonu, izometrik görünüm, sekizgen taban, mat beyaz-gri metal, işlevini gösteren 3-4 detay (çanak anten, kol), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Sensör dizisi**
```
Tek bir sensör dizisi, izometrik görünüm, üç ayaklı çanak, mat beyaz-gri metal, işlevini gösteren 3-4 detay (direk dizisi), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

#### Araçlar

> Hazır promptları değiştirebilirsiniz. Daha özgün tasarımlar için araştırma yapın. Kendi modellemelerinizi kullanın. Eskizlerinizi de yükleyebilirsiniz.

**Buggy**
```
Tek bir buggy, izometrik görünüm, açık 4 tekerlekli şasi, mat beyaz-gri metal, işlevini gösteren 3-4 detay, düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Keşif rover**
```
Tek bir keşif rover, izometrik görünüm, 6 tekerlek, mat beyaz-gri metal, işlevini gösteren 3-4 detay (anten, kamera direği), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Dozer**
```
Tek bir dozer, izometrik görünüm, palet, mat beyaz-gri metal, işlevini gösteren 3-4 detay (ön bıçak), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Forklift**
```
Tek bir forklift, izometrik görünüm, palet, mat beyaz-gri metal, işlevini gösteren 3-4 detay (çatal, kabin), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Mobil 3D yazıcı**
```
Tek bir mobil 3D yazıcı, izometrik görünüm, tekerlekli taban, mat beyaz-gri metal, işlevini gösteren 3-4 detay (robot kol), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Tarayıcı**
```
Tek bir tarayıcı, izometrik görünüm, küçük araç, mat beyaz-gri metal, işlevini gösteren 3-4 detay (çanak), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Ekskavatör**
```
Tek bir ekskavatör, izometrik görünüm, palet, mat beyaz-gri metal, işlevini gösteren 3-4 detay (mafsallı kol, kepçe), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Kamyon**
```
Tek bir kamyon, izometrik görünüm, büyük kasa, mat beyaz-gri metal, işlevini gösteren 3-4 detay (6 tekerlek), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

#### Astronot ve ek modeller

> Hazır promptları değiştirebilirsiniz. Daha özgün tasarımlar için araştırma yapın. Kendi modellemelerinizi kullanın. Eskizlerinizi de yükleyebilirsiniz.

**Astronot**
```
Tek bir astronot figürü, izometrik görünüm, uzay giysisi, mat beyaz-gri, işlevini gösteren 3-4 detay (kask, sırt çantası), düz açık gri arka plan, gölge yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Regolit kaya**
```
Tek bir regolit kaya, izometrik görünüm, düzensiz gri kaya, mat gri taş, işlevini gösteren 3-4 detay (pürüzlü yüzey, küçük ve büyük iki boy), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**Güneş paneli direği**
```
Tek bir güneş paneli direği, izometrik görünüm, uzun dikey direk, mat beyaz-gri metal, işlevini gösteren 3-4 detay (üstte eğik panel, taban plakası), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```

**İletişim anteni**
```
Tek bir iletişim anteni, izometrik görünüm, kafes direk, mat beyaz-gri metal, işlevini gösteren 3-4 detay (çanak anten, taban plakası), düz açık gri arka plan, gölge yok, insan yok, yazı yok, logo yok, bayrak yok, çevresinde arazi yok.
```


**Kredi (tahmin):** en az 20 dolar (zorunlu 24, gereksinim) · önerilen 30 dolar · üst seviye 50 dolar · astronotlar +2 ile +6 dolar.
1 kredi yaklaşık 0,01 dolar (Tripo API blogu: https://www.tripo3d.ai/blog/what-3d-model-generation-api-can-convert-images-or-text-into). Tahmindir; ilk modelde `--dry-run` gerçek krediyi gösterir. Takım başına bir kişi yükler. Takım bir sınır seçer; Code bunu karar günlüğüne yazar ve sınırı aşmaz.
**Yedek plan:** Model beklenen gibi çıkmazsa nedenini söyle (şekil, detay, malzeme) ve yeni promptla yeniden üret. O sırada sahnede geçici basit blok (küp, silindir) durabilir, ama sonunda seçilen seviyedeki yapıların hepsi tamamlanır.
**Karar kartları:** seviye (zorunlu 24 / üst 35) · detay (standart / akademik, önerilen akademik) · stil (gerçekçi / stilize) · ek modeller (isteğe bağlı).
**Astronotlar:** mürettebat sayısı kadar, her biri ayrı model; diğer modellerle birlikte Tripo ile üretilir.
**Not:** Statik modüller için rig ve animasyon gerekmez. Tripo yürünebilir iç mekân üretmez; iç mekân plan ve alan mantığıyla kodda çözülür.
**Ek kartlar (kit güncellemesi):**
- **Astronot yürüsün mü? (yalnız Faz 2 görev sistemi C ise)** A Yürüsün: Tripo rig, yürüme ve bekleme animasyonu (önerilen) / B Duran model. Bizim denemede yaklaşık 45 kredi (tahmin); ilk astronotta --dry-run ile doğrula. Karar Faz 3'te, uygulama Faz 4'te.
- Statik modüller için rig gerekmez. Faz 3 videosu rig adımını göstermez: yalnız yazılı anlatım, ek video.
**Serbest kart:** Bu fazda kartlarda sunulmayan, değiştirmek istediğin bir şey var mı? (yoksa 'yok' yaz)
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
**Başlarken (kontrol):** Seviye, mürettebat, olay, kütle bütçesi, açılma günü, yapım süresi, adet sınırı, sökme, taşıma, yön, aşınma ya da astronot kararı; gezegen, bölge sayısı, zaman modeli, inşaat saati, gün sonu sorusu, görev sistemi (seçildiyse görev türleri, astronot adı, astronot hareketi) günlükte yoksa önce sor, `karar-gunlugu.md`'ye yaz. Bağımlılık nedeniyle atlanan kart "atlandı: neden" diye yazılır (bkz. `2-GOREV-VE-CEKIRDEK.md` §12). Astronot modeli eksikse o an üretilir.
**Yapılacaklar:** Modül yerleştirme (ızgara, yeşil/kırmızı önizleme, "önce → sonra" etkisi) · koridor / hava kilidiyle bağlanma kontrolü · komşuluk, mesafe ve bölge çarpanları · günlük kaynak dengesi · zaman ilerlemesi (gün 24 saatlik bütçe, iş saat harcar; duraklat / 1x / 2x yalnız Faz 2 zaman modeli B'de) · başarı yüzdesi · başarısızlıkta kısa rapor ve "tekrar dene".
**Ek (yeni kartlara göre):**
- "Günü bitir" modu (önceki adı "Gün geçir"): tur tabanlı ana moddur; 1x / 2x yalnız Faz 2'de otomatik akış seçildiyse yanına gelir.
- Moral 0–100: Yaşam grubunda tek gösterge (3 grup sınırı aynı kalır).
- Seçilen olaylar geri sayımlı ön uyarıyla gelir; etkilenecek modüller önceden bilinir.
- İkmal: iniş alanı varsa belli bir günde ikmal gelir.
- Bilim puanı: bilim istasyonu ve rover garajı üretir; Görev grubuna girer.
- Kütle bütçesi açıksa toplam ağırlık sınırı kontrol edilir.
- Açılma günü, inşaat kuyruğu (aynı anda en fazla 2), adet sınırı, döndür / taşı / sök: Faz 2 kartlarına göre.
- **Denge testi:** seçilen süre (10 ya da 14 gün) içinde zorunlu 24 yapının hepsi açılıp kurulabiliyor mu?
- **Oyun sonu:** süre dolunca ya da oksijen, su, gıda sıfırlanınca biter; rapor: "Zorunlu 24'ten X yapı tamamlandı", eksikler ve kaybettirdiği puan.
**Karar kartları:** denge sayıları.
**Ek kartlar (kit güncellemesi):**
- Ana mod saat harcamadır: gün 24 saatlik bütçe. 1x / 2x yalnız Faz 2'de zaman modeli B seçildiyse. "Gün geçir" yerine "Günü bitir".
- Görev ve inşaat işleri günden saat düşer (Faz 2 inşaat saati kartına göre).
- Gün sonu sorusu (Faz 2 kartına göre).
- Görev sistemi seçime göre: B yapı eylemleri; C astronot yapıya yürür, tur tabanlı. Astronot hareketi Faz 3 kararına göre.
- Kaydet ve devam et: tarayıcıda (localStorage); açılışta "Yeni oyun" ve "Devam".
- Denge testi aynı: zorunlu 24 seçilen süreye sığıyor mu (saat düşümü dahil).
**Serbest kart:** Bu fazda kartlarda sunulmayan, değiştirmek istediğin bir şey var mı? (yoksa 'yok' yaz)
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
- Ekranda sürekli: "Mürettebat: N · Gün X/Y"; "Günü bitir" düğmesi (önceki adı "Gün geçir"), kalan saat ve moral göstergesi.
- Olay uyarı şeridi: geri sayımlı; üstüne gelince etkilenecek modüller listelenir, olayda ekran rengi hafifçe değişir.
- Yerleştirme önizlemesi: geçerli kare yeşil, geçersiz kırmızı taralı; koridora bağlı olmayan modülde uyarı.
- Kaynak panelinde her satırda +/− net akış; tıklayınca üretim / tüketim kırılımı.
- Bölge kartında tehdit ve kaynak için 4 kademeli çubuk. İsteğe bağlı: "Mevcut hedef" kartı.
**Karar kartları:** gösterge seçimi, uyarı dili, renkler.
**Ek kartlar (kit güncellemesi):**
- **Ana menü nasıl olsun?** A Başla/Devam, Kaydet, Bilgi ve kaynaklar, Ayarlar, Açılışı izle (önerilen) / B Yalnız Başla. "Bilgi ve kaynaklar", Faz 7'deki tek sayfanın oyun içindeki karşılığıdır.
- **Açılış sahnesi olsun mu?** A Olsun (Esc ile geçilir) / B Olmasın.
- **Mini harita olsun mu?** A Olsun, açıklamalı (dolu, kesikli, gri, yerleştirilemez) / B Olmasın. Harita yalnız işe yarıyorsa.
- **Bölge özet kartı olsun mu?** A Olsun (önerilen) / B Olmasın. Bölgenin tehdit ve kaynak özeti.
- **Gün sonu özeti nasıl olsun?** A En fazla 5 sayı, NASA / Oyun rozetli, "gün sonunda duraklat" anahtarı (önerilen) / B Olmasın.
- **Oyuncuya yol gösterilsin mi?** A Kapalı / B "Sıradaki işler" düz listesi (önerilen) / C Karakterli rehber (önerilmez).
- **Bilgi notları olsun mu?** A "Gerçek bilgi" notu, kaynak adıyla (önerilen) / B Olmasın.
- **Canlılık öğeleri?** A Işık (güneş açısı), toz, yapı ışığı/duman, gün-gece; her biri veriye bağlı (önerilen) / B Yalnız gün-gece / C Hiçbiri.
**Serbest kart:** Bu fazda kartlarda sunulmayan, değiştirmek istediğin bir şey var mı? (yoksa 'yok' yaz)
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
**Serbest kart:** Bu fazda kartlarda sunulmayan, değiştirmek istediğin bir şey var mı? (yoksa 'yok' yaz)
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
**Ek kartlar (kit güncellemesi):**
- Son gün kuralına ek: öğrenci yine de yeni bir şey isterse Claude kalan süreyi söyler, Ek İstek Kartı ile sorar, istenirse yapar.
- Akademik sunum iskeleti (oyunda değil, sunumda; 8–10 slayt): 1 Problem ve amaç · 2 İhtiyaç programı · 3 Yöntem (karar kartları) · 4 Veri ve literatür · 5 Tasarım kararları ve gerekçeleri · 6 Sonuçlar (ekran görüntüleri, denge testi) · 7 Sınırlılıklar · 8 Kaynakça.
- Sunumu Claude Code hazırlar: Claude sohbet (danışman) hazır bir prompt verir, öğrenci Code'a yapıştırır; Code karar-gunlugu.md, varliklar/KAYITLAR.md, arastirma.md ve ekran görüntülerinden sunumu PDF olarak üretir, öğrenci Drive'a yükleyip bağlantıyı Teslim sayfasına yapıştırır.
**Serbest kart:** Bu fazda kartlarda sunulmayan, değiştirmek istediğin bir şey var mı? (yoksa 'yok' yaz)
**Bitti sayılır:** Herkesin açabileceği bağlantı çalışıyor · yedek demo ve ekran kaydı hazır · veri sayfası ve sunum hazır.

> **Çalışma bitti, şimdi ne yapacaksın?**
> 1. Claude Code'a "devir-notu.md dosyasını güncelle" de.
> 2. Sıradaki faz yok; yeni sohbet ya da yeni Claude Code oturumu açmana gerek yok.
> 3. Teslim adımlarına bak (2-GOREV-VE-CEKIRDEK.md, "Teslim").

© 2026 Said Bilal Darıyemez · Tüm hakları saklıdır
