# 4 · Veri Kaynakları

> Sitedeki "Kaynaklar" sayfasıyla aynı liste. Öğrenci siteden veri çekmez: bu dosya yeterlidir,
> gerçek veriyi Claude Code doğrudan NASA'dan alır.

## Altın kural: veri dürüstlüğü

1. **Gerçek veri** ile **oyun kuralı** ayrıdır. Arayüzde ve belgelerde karıştırma.
2. Uydurma ya da tahmini bir sayı **NASA verisi gibi gösterilmez**. Oyun kuralıysa "oyun kuralı" yaz.
3. Gerçek veri çekildiğinde bir **kopya (snapshot)** olarak `src/data/` içine kaydedilir; her kayıtta `source`, `url`, `fetchedAt` (çekilme tarihi) ve `license` bulunur.
4. Canlı veri çekilirse, 6 saniyelik zaman aşımı ve kopyaya geri dönüş olur. Arayüz **CANLI** ya da **KAYITLI + tarih** rozeti gösterir. Kopya **asla canlı diye etiketlenmez.**
5. Bilgi emin değilsen kaynağını yaz ya da "doğrulanmadı" de.
6. NASA logosu, bayrağı ya da görev yaması kullanılmaz. Kurum adı yalnızca veri kaynağı olarak geçer.

## NASA ve ortak kaynaklar

| Kaynak | Ne işe yarar | Oyunda neye dönüşür | Bağlantı |
|---|---|---|---|
| **NASA Açık API** | Birçok NASA veri setine tek girişten erişim | Verileri otomatik çekme | https://api.nasa.gov |
| **DONKI** (Uzay Havası Veritabanı) | Güneş patlamaları ve uzay havası olayları | Radyasyon riski olayları, fırtına uyarıları | https://ccmc.gsfc.nasa.gov/tools/DONKI/ |
| **OSDR** (Açık Bilim Veri Deposu) | Uzay yaşamı ve astronot sağlığı araştırmaları | Mürettebat sağlığı kuralları için dayanak | https://osdr.nasa.gov |
| **RadLab** | Radyasyon dozu ölçümleri | Doz sınırı ve korunma kuralları | bağlantı teyit bekliyor (OSDR içinde aranabilir) |
| **Mars Trek** | Gerçek Mars yüzey ve arazi haritaları | Yerleşim alanı ve arazi | https://trek.nasa.gov/mars/ |
| **Moon Trek** | Gerçek Ay yüzeyi verisi | İniş bölgesi seçimi | https://trek.nasa.gov/moon/ |
| **CSA** (Kanada Uzay Ajansı) | Kanada Uzay Ajansı'nın açık veri ve içerikleri | Ek içerik | https://www.asc-csa.gc.ca |

## Esin kaynağı
- **NASA Moonbase Alpha**: NASA'nın Ay üssü oyunu, nasıl bir oyun olabileceğini görmek için. https://robotics.nasa.gov/moonbase-alpha-nasa-video-game/

## Araçlar
- **Claude:** fikir, araştırma ve kodlama yardımcısı.
- **three.js** (https://threejs.org): tarayıcıda 3D gösterim kütüphanesi.
- **Tripo** (https://developers.tripo3d.ai/tr/docs/cli): metin veya görselden 3D model. Not: yürünebilir iç mekân üretmez.

## Bölgeye göre neyi nerede arayacaksın (öneri)
- **Güneş/radyasyon olayı:** DONKI'de bir tarih aralığı seç, olay kayıtlarını çek.
- **Arazi ve eğim:** Moon Trek veya Mars Trek'te bölgeyi seç; basitleştirip kendi kurallarına çevir.
- **Astronot sağlığı ve radyasyon sınırı:** OSDR ve RadLab; sayıyı kullanırsan kaynağını yaz.

## Her kullandığın kaynağı kaydet
Kullandığın her veri, model ya da dış kaynak için `karar-gunlugu.md` ya da `varliklar/KAYITLAR.md` içine
ad, bağlantı, tarih ve lisansı yaz. Sunumda bu liste kaynakçan olur.
