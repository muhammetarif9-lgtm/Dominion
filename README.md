# DOMINION • Sınır Krallıkları

Bu paket yayımdaki V9 tabanından geliştirilmiş **sürüm 10**'dur. Paket adı talep edildiği gibi `DOMINION-V8.zip`; oyun içindeki sürüm numarası 10'dur.

## Oynat / GitHub Pages

1. ZIP'i çıkar. Tek dosyalık sürüm için ZIP'in en üstündeki **index.html** dosyasını Chrome'da aç. Bütün oyun varlıkları bu dosyanın içindedir; çevrimdışı çalışır.
2. GitHub Pages'e yükleyeceksen **yalnız bu index.html** dosyasını seç. `kaynak/index.html` farklıdır ve tek başına çalışmaz.
3. Mevcut yayına dokunmadan denemek için GitHub deposunda yeni bir alt klasör oluştur, üstteki index.html'yi onun içine yükle ve Pages adresine klasör adını ekle.
4. Kaynak kodda çalışırken `kaynak` klasörünü bütün halinde kullan. Geliştirme için o dizinde `python3 -m http.server 8000` veya eşdeğer statik bir sunucu yeterli. Derleme, hesap, CDN ve oyun sunucusu gerekmez.

Aynı GitHub Pages origin'inde eski DOMINION kayıtlarını okumak için eski kayıt anahtarı korunur. Yeni kayıtlarda üç manuel yuva ve otomatik yuva bulunur. Başka cihazdaki veya çevrimdışı dosya origin'indeki kayıt otomatik taşınmaz. Gerçek oyunda önce ayrı yuvaya kaydetmek güvenlidir.

## Çalışan başlıca yenilikler

- Karma render: WebGL arazi + Canvas sprite ve arayüz. Üç grafik düzeyi, ekran dışı çizim elemesi, bölgeye göre doku, rölyef, köprüler, yeni sinematik kapak. Önceden çizilmiş WebP oyun kareleri, miras görselleri, 10 özgün elit birlik modeli ve özgün ses sentezi.
- 2–5 medeniyet, 10 medeniyet profili, farklı özel birlikler ve iki başlangıç süvarisinin kimliği, armalar, medeniyete özel araştırma, ayrı kaynak ve nüfus seçenekleri. Beş köylü + iki atlı; başlangıç kapasitesi 10 ve ev başına +5. Oyuncu işçileri emri bekler.
- Tam karanlık savaş sisi; geçmişte keşfedilen alanlar gölgeli. Harita bölgesel kümeler üretir, en yakın maden türleri farklıdır; kara orduları köprü/geçit üzerinden geçer. Yol bulma binaları, ağaçları ve madenleri engel sayar, seçili grubu bozmaz. Hat, kama, kare, sütun, çember, dağınık.
- Kazma, balta, sepet, tarla, çekiç, yay, süvari adımları ve piyade için yeni kareler. Madenler, birimler, ağaçlar ve çağlara ait bazı yapılar ayrı görünür. Tarlalar, geyik canı ve iki aşamalı av, kıyıdan balık, limandan balıkçı teknesi, tohum/yem/süt/et/yumurta, iki tahıl ve hayvanların yemle üretimi/çoğalması.
- Depo gelmeden stok artmaz. Taş 1000/75, altın 1000/100, demir 1500/75, odun 250/50, av 100/25, meyve 150/35. Ağaç yeniden başka yerde fidan olarak büyür; madenler uygun bölgede başka noktada açılır.
- İnşaat önizlemesi, ayrı onay, çok köylüyle hızlanma, yeni şehir kapısı, hastane, han, meydan, saray, kütüphane ve çeşme işlevleri; kuyruk, zırh ve araştırma. Dört çağ, bina/teknoloji önkoşulları, 10 medeniyete özel araştırma dahil 21 teknoloji.
- Açıkça çalışan ticaret kervanı ve ticaret gemisi rota mantığı, barış/ittifak/geçici ateşkes, kaynak gönderme. Rakipler aynı üretim maliyetlerini öder, kaynaklarına göre işçi ve asker üretir. Rakipler birbirleriyle ilişki kurar. Temel emirler: saldırı, savunma, devriye, tutma, geri çekilme.
- İsteğe bağlı gece-gündüz, mevsim tonu, kıtlık ve moral; 0.5×/1×/2×/3× hız; ses/müzik/ortam ayarları; birden fazla kayıt. Rakipler bitince oyun kapanmaz.

## Sınırlar

Bu sürüm tam 3B bir motor değildir. Her medeniyetin her bina, asker ve ibadet yapısı için ayrı dört yönlü animasyon seti yoktur. Bazı yapılar ortak varlık kullanır. Özel birlikler görsel ve kural olarak ayrılır, fakat her birinin özgün tam saldırı/ölüm seti yoktur. Ata ilk binme geçişi yok; atlı adım kareleri var. Hafif/heavy süvari ve iki tahıl var, ancak tüm olası ürünler/hayvanlar yok. Ticaret ve diplomasi yapay zekâsı basit kurallı; tam stratejik müzakere yok. Yeni medeniyetlerin sonradan ortaya çıkması, isyan, salgın, afet ve çok oyunculu sunucu uygulanmadı. Sesler prosedürel; harici kayıt dosyası gerekmez. Tarayıcıda yatay telefon taklidi gerçek Android cihaz performansının kanıtı değildir.

## Kaynak yerleşimi

`engine.js` V9 çekirdek simülasyonunun uyumluluk tabanı; `engine/` navigasyon, arazi ve karakter katmanları. `systems/` çalışma, savaş, dünya, arayüz, ses ve sivil bina kuralları; `ai/` rakip ekonomisi; `civilizations/` kurallar ve arma verileri; `style.css` ve `css/` arayüz. `assets/` kullanılan WebP görüntüler; ses algoritmaları `systems/audio.js`. V9 kayıtları için çekirdeğin bazı eski fonksiyonları tutulur.

Tarayıcı ve simülasyon testleri `tests/` altında. Son çalıştırma ve sınırlamalar için **TESTLER.md**.
