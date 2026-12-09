# Test senaryoları

| Katman          | Senaryo                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vitest          | Görev geçişleri ve numarası; proje tarihleri; normalleştirilmiş e-posta; etkinlik; atama ve silme kısıtları; Türkçe arama; sıralama ve sayaç; takvim tarihi; yedek, CSV, şema ve kota |
| Bileşen         | Zorunlu alan; oluşturma ve düzenleme; iptal ve silme; yerel yazma hatası; dil, tema ve değiştirme onayı                                                                               |
| Playwright      | İlk yükleme, CRUD, yenileme, URL filtreleri, seçici ve klavyeyle çalışma, fare ve klavye pano taşıma, ilişki kısıtları, gerçek indirilen dosyalar, yedek reddi ve içe aktarma         |
| Tarayıcı ve axe | 7 rota ve 7 genişlik kombinasyonu, iki tema, oluşturma diyaloğu ve ayrıntı çekmecesi, beklenmeyen tarayıcı ve konsol hataları                                                         |
| Görsel          | Masaüstü, mobil, takım, boş durum, ayarlar, geçersiz girdi ve tema görüntüleri                                                                                                        |

Testler örnek tarih olarak 9 Aralık 2026 kullanır. Birim bileşen bağlamlarından tarayıcı profiline veri taşınmaz. CI Chromium kullanır.
