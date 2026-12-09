# Mimari

```mermaid
flowchart LR
  Route["React Router sayfaları"] --> Context["Context + reducer"]
  Context --> Domain["Saf kayıt komutları"]
  Domain --> Store["Sürümlü saklama adaptörü"]
  Store --> Local["LocalStorage"]
  Store --> Schema["Zod ve ilişki doğrulaması"]
  Context --> Selectors["Türetilmiş seçiciler"]
  Selectors --> Route
  Context --> Exports["JSON yedeği ve görev CSV'si"]
```

Sayfa bileşenleri kayıt yazarak birbirlerini güncellemez. Komut, son onaylı durum üzerinden geçişi hesaplar. Adaptör önce mevcut depolama kopyasını kontrol eder ve tek anahtara yazar. Yazma başarılıysa reducer yeni durumu yayımlar. Kota hatasında kayıt listesi ve sayaç değişmez. Geçersiz saklama verisi salt okunur kurtarma görünümünde korunur.

UI durumu düzenleyici, mobil menü ve geri yükleme önizlemesinde tutulur. Arama, filtre, sıralama ve sayfa URL sorgusuna bağlanır. İstatistikler görevlerden hesaplanır. Rotalar ayrı derleme parçalarına ayrılır. Tarayıcı uygulaması HTTP API çağrısı yapmaz.

Aynı origin'de sekmeler ortak depolamayı kullanır. Uygulama depolama olayıyla uyarır ve eski veriye dayalı yazmayı reddeder. Okuma ve yazma tarayıcılar arası atomik bir kilit oluşturmaz. Eşzamanlı yazma desteklenmez.
