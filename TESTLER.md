# Tarayıcı ve simülasyon testleri

Testler Chromium'da gerçek sayfa ve JavaScript simülasyonu üzerinden yürütüldü. Çevrimdışı tek dosyalık paket ayrıca açıldı. Sadece sözdizimi kontrolüyle sınırlı değildir.

| Kontrol | Sonuç |
| --- | --- |
| Açılış, medeniyet kartları, sefer ayarları, başlangıç | Geçti; beş medeniyetin her birinde beş köylü, iki atlı, 10 kapasite |
| Chromium WebGL arazi, doku ve model yükleme | Geçti; masaüstü ve 844×390 dokunmatik görünüm |
| Seçimi art arda dokunarak artırma, emirde grubu koruma, iki parmakla yakınlaştırma | Geçti |
| Ağaç/duvar/bina etrafından yol bulma, köprü, liman yaklaşımı, altı diziliş, grup mesafesi | Geçti |
| Ağaç emri, rezerv azalması, taşıma sırasında stoğun artmaması, depoya dönüş | Geçti |
| Altı kaynak için istenen rezerv/taşıma sınırları | Geçti |
| Av: görünen atış, ilk isabetten sonra hayatta kalan geyik, ikinci isabet, karkas | Geçti |
| İnşaat, ev tamamlanınca +5 kapasite | Geçti |
| Tarla ürününün taşınması, yem ayrı stoğa teslimi, hayvan yemi/tüketimi/çoğalma, kıyı ve tekne balıkçılığı | Geçti |
| Fidanın yeniden büyümesi, yakında kaynak kalmayınca boşta bekleme | Geçti |
| Başlangıç ateşkesinde düşmanlığın kapanması, süresi bitince savaşın mümkün olması | Geçti |
| 20 dakika hızlandırılmış oyun, rakiplerin kaynak toplaması, inşaatı ve çağ atlaması | Geçti; uzun koşu yakl. 15 sn makine simülasyon süresinde; gerçek cihaz FPS ölçümü değil |
| Bilinmeyen haritanın kapalı olması, manuel kayıt, otomatik kayıt, devam ve V8/V9 anahtarını görme | Geçti |
| Araştırma ücret/etkisi, asker karşıtlıkları, diplomasi, geçici ateşkes, tamamlanan ticaret rotasında ödeme | Geçti |
| Ses yalnız kullanıcı etkileşiminden sonra başlar, bağımsız ses ayarları ve görünmez sekmede askıya alma | Geçti |

Fiziksel Android cihaz, yüzlerce ekranda görünür birimle uzun FPS profili, her medeniyet/harita kombinasyonu ve çok saatli bellek sızıntısı testi yapılmadı. Yaşayan dünya seçenekleri ve kültür yapılarının tüm kombinasyonları uçtan uca kapsanmadı.

## Tekrar çalıştırma

Geliştirme ortamında, klasör yolları test dosyalarında belirtilir. `navigation.cjs`, `military.cjs` ve `economy.test.cjs` Node.js ile çalışır. Tarayıcı testleri Playwright ve Chromium ister; uygulamada bu bağımlılıklar yoktur. `tests/campaign.cjs` bağımsız HTML'yi argüman alır. Browser testi varsayılan ortam yolundan farklı bir Chromium kullanıyorsa test başındaki değişken/verilen ortama uygun executable uyarlanabilir.
