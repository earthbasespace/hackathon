# 3 · Fazlar

> Sitedeki yol haritasıyla aynıdır. Fazlar **gün değil, çalışma aşamasıdır**; takım hızına göre
> bir fazda birkaç saat ya da bir gün geçirebilir. Faz eklenebilir ya da çıkarılabilir; bunu
> karar günlüğüne yaz.
>
> Her fazın sonunda: tarayıcıda dene → "bitti sayılır" maddelerini kontrol et → sohbetten
> **devir notu** al → siteden fazı işaretle → yeni sohbet aç.

Tripo komutları sürüme göre değişebilir. Kaynak: Tripo CLI resmî belgesi
(https://developers.tripo3d.com/en/docs/cli.md). Kitteki komutla resmî belge ya da
`tripo docs --llm` çıktısı çelişirse **resmî belge geçerlidir**; Claude Code komutu kendisi doğrular.

---

## Faz 0 · Kurulum
**Amaç:** Araçlar çalışsın, bir kez bile bozulmasın.
**Zaten yapıldı (video 1):** Claude Desktop ve Claude Code kurulumu.
**Yapılacaklar**
1. GitHub hesabı aç (ücretsiz). Tripo hesabını **tripo3d.ai**'den aç (ücretsiz). Model üretimi komut satırı (API) kredisiyle yapılır: Tripo Developer sayfasından başlangıç için yaklaşık 10 dolarlık kredi yükle (takım başına bir kişi yükleyebilir). Web üyeliğinin kredisi bu işe geçmez.
2. Claude **Project** oluştur ve 5 kit dosyasını Project'in **dosya (knowledge) bölümüne** ekle; sohbete değil (bkz. 1-DANISMAN-TALIMATI.md).
3. Boş bir proje klasörü aç, Code'da seç, aynı 5 dosyayı klasöre olduğu gibi sürükle. Danışmanın verdiği başlangıç promptunu Code'a ver. Dosyaları düzenlemeyi Code yapar (`5-CLAUDE.md` → kökte `CLAUDE.md`, diğerleri → `kit/`).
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

## Faz 2 · Planlama
**Amaç:** Kuralları ve yerleşimi çizmek.
**Karar kartları (sırayla):** simülasyon süresi (7/10/14 gün, öneri 10) · modül listesi (8 / 10 / 12 modül; örnek: 3 zorunlu, gerisi isteğe bağlı; kesin liste Faz 3'te) · bağlanma ve komşuluk tablosu · başarı formülü ve kaybetme koşulu · tek gösterge paneli taslağı.
**Not:** Gerçek veriden gelen kuralı ve takımın uydurduğu oyun kuralını ayrı sütunlarda yaz.
**Bitti sayılır:** Kural tablosu (`kurallar.md`) ve ekran taslağı hazır · takım onayladı · kararlar günlükte.

## Faz 3 · Varlıklar (3D modeller)
**Amaç:** Kendi tasarladığınız modülleri 3D modele çevirmek.
**Başlangıçta:** `tripo doctor` ve `tripo balance` tekrar çalıştır.
**Önemli:** Üssün tamamı tek görselle Tripo'ya verilmez. Her modül ayrı ayrı, sırayla üretilir.

**Adım adım (kim ne sorar, kim ne yapar)**
1. **Modül listesi (danışman sorar).** Danışman karar kartıyla sorar: "Üs kaç modülden oluşsun: 8, 10 ya da 12?" Her modülün amacını bir cümleyle yazar. Takım hangi modüllerin **zorunlu** (örnek: 3 tane), hangilerinin **isteğe bağlı** olduğunu seçer. İsteğe bağlı modüller verimliliği artırır ya da azaltır. Zorunlu modüllerin sayısı ve adları **örnektir, takım kararıdır**; kesin değerler NASA araştırmasından sonra gelir. Liste karar günlüğüne yazılır.
2. **Görsel promptu (danışman verir).** Sıradaki modül için (örnek: Sera) danışman kısa bir görsel promptu yazar. Takım olduğu gibi kullanır ya da düzenler.
3. **Görseli üret (takım yapar).** Takım promptu görsel üretim aracına (Flow; isteyen Gemini) verir ve çıkan görseli Claude Code'a verir. Kendi çizdikleri bir eskiz de olur (kara kalem, boyalı kalem). Claude Code görseli `eskizler/` içine kendisi kaydeder.
4. **Görseli incele (Claude Code yapar).** Claude Code görsele bakar ve takıma sade bir cümleyle söyler: "Bu görsel modele çevrilmeye uygun" ya da "Bu fazla karmaşık, sadeleştirelim." Karmaşıksa daha basit yeni bir prompt önerir; takım yeni görseli üretir ve 3. adıma dönülür.
5. **Modele çevir (Claude Code yapar).** Tripo CLI **görselden model üretmeyi** destekler (örneğin `tripo make eskizler/sera.png`); Code komutun güncel biçimini `tripo docs --topic commands/make` ile doğrular. Önce `--dry-run` ile kredi tahmini alır, takıma söyler ve onay ister. Onay gelince modeli üretir, GLB olarak **kendisi** `varliklar/` içine koyar; takımdan dosyayı elle indirip sürüklemesini istemez. Poligonu yaklaşık **25 bin üçgen** civarında tutar (tarayıcı yavaşlamasın). Modeli tarayıcıda takıma gösterir.
6. **Kaydet, sıradakine geç (Claude Code yapar).** Her dosyayı `varliklar/KAYITLAR.md` içine yazar: ad, nasıl üretildi, tarih, görsel ve prompt. Sonra sıradaki modül için 2. adıma dönülür. Her modülde önce tek model denenir.
7. **Birleştir (Claude Code yapar).** Tüm modüller bitince hepsini three.js sahnesinde bir araya getirir.

**Kredi sınırı:** Takım ne kadar kredi harcanacağını seçer; Code bunu karar günlüğüne yazar ve sınırı aşmaz.
**Yedek plan:** Model beklenen gibi çıkmazsa basit bloklar (küp, silindir) ve en fazla 1–2 Tripo modeli. Hazır kütüphaneden model alırsan lisansını (tercihen CC0) kayda yaz.
**Karar kartları:** modül sayısı (8 / 10 / 12) ve zorunlu / isteğe bağlı modüller · stil (gerçekçi / stilize) · hangi yapı Tripo'dan hangisi basit blok.
**Not:** Statik modüller için rig ve animasyon gerekmez. Tripo yürünebilir iç mekân üretmez; iç mekân plan ve alan mantığıyla kodda çözülür.
**Bitti sayılır:** Zorunlu modüllerin hepsi üretildi · seçilen modüller GLB olarak üretildi ve three.js sahnesinde görünüyor · kayıt dosyası dolu · harcanan kredi not edildi.

## Faz 4 · Çekirdek
**Amaç:** Simülasyon mantığı.
**Yapılacaklar:** Modül yerleştirme (ızgara, yeşil/kırmızı önizleme) · koridorla bağlanma kontrolü · komşuluk ve bölge çarpanları · günlük kaynak dengesi · zaman ilerlemesi · olaylar (örneğin güneş fırtınası, `4-VERI-KAYNAKLARI.md`'deki gerçek bir kayıttan) · başarı yüzdesi.
**Karar kartları:** denge sayıları, olay sıklığı.
**Bitti sayılır:** Yerleşim değişince sayılar değişiyor · bağlantısız modül üretmiyor · seçilen sürede kazanma/kaybetme durumu var.

## Faz 5 · Arayüz
**Amaç:** Tek ekranda okunabilir gösterge paneli.
**Yapılacaklar:** En fazla 6 gösterge, bar + sayı + akış · kritik seviyede kırmızı yanıp sönme · modül üstünde verim yüzdesi ve uyarı ikonu · başarı yüzdesi sürekli görünür · harita yalnızca işe yarıyorsa · kütüphane/bilgi bölümünde kaynaklı bilgi.
**Karar kartları:** gösterge seçimi, uyarı dili, renkler.
**Bitti sayılır:** Açıklama olmadan yeni biri durumu okuyabiliyor.

## Faz 6 · Test ve cila
**Amaç:** Hatasız ve anlaşılır uygulama.
**Yapılacaklar:** Takım dışından 2 kişiye dene · hataları listele · dengeyi ayarla · telefonda ve bilgisayarda dene · donma var mı bak.
**Bitti sayılır:** Test notları yazıldı, belirlenen hatalar giderildi.

## Faz 7 · Yayın ve sunum
**Amaç:** Paylaşmak.
**Yapılacaklar:** GitHub Pages'e yayınla (Claude Code `gh` ile yapar; giriş için `gh auth login`) · kısa sunum hazırla · karar günlüğünü ve kaynak kayıtlarını ekle.
**Bitti sayılır:** Herkesin açabileceği bağlantı çalışıyor · sunum hazır.
