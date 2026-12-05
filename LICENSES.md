# Görsel, kod ve ses kaynakları

- V10'a eklenen `r10-*.webp`, `a10-*.webp` ve `cover10.webp` dosyaları bu oyun için üretilmiş özgün yapay zekâ görsellerinden hazırlanmıştır. Arka planlar, biyom dokuları, yapılar, hayvanlar, iki ana animasyon atlası ve 10 özel birim bu gruba dahildir. Alpha ayrımı ve WebP dönüşümü yerel olarak yapıldı.
- Diğer WebP görseller ve V9 uyumluluk çekirdeği, kullanıcının daha önce teslim edilmiş DOMINION V8/V9 proje paketlerinden gelir. Ayrı üçüncü taraf görsel lisansı kaydı bu paketlerin yanında bulunmuyordu. Age of Empires çalıştırılabilir dosyaları, dokuları, logoları ve ekran görüntüleri pakete dahil edilmedi; sağlanan ekran görüntüleri yalnızca görsel yön için incelendi.
- Medeniyet kartlarının kalkan/arma çizimleri oyuna özgü stilizasyonlardır; tarihî semboller birebir akademik rekonstrüksiyon iddiasıyla kullanılmaz.
- Müzik ve ses efektleri Web Audio ile bu paket için üretilir; kopyalanmış kayıt, müzik veya dış ses hizmeti yok. Ayrıntılar `assets/sounds/README.md` dosyasında.
- Çalışma zamanında üçüncü taraf oyun motoru veya CDN kullanılmaz. Tarayıcı testleri Playwright ile çalıştırılır; Playwright ve test Chromium'u oyuna gömülü değildir.
