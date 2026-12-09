# Test raporu

## Kurulum, kapsam ve güvenlik

9 Aralık 2026. Windows üzerinde Node 24.19.0 ve npm 12.2.0 ile GitHub'dan temiz klon alındı. npm ci, npm run check ve npm audit --audit-level=moderate geçti. Vite geliştirme sunucusu ve üretim önizlemesi başlatıldı. npm audit, 408 paket üzerinde 0 bilinen güvenlik açığı bildirdi. Netlify TOML dosyası ayrıştırıldı ve build hedefi ile SPA rewrite değerleri doğrulandı.

Vitest ve React Testing Library, 5 dosyada 22 test. Kapsam giriş noktası dahil bütün src JS ve JSX dosyalarını içerir.

| Ölçüm     | Gerçek | Hedef |
| --------- | -----: | ----: |
| İfade     | %86,68 |   %85 |
| Satır     | %87,51 |   %85 |
| Fonksiyon | %81,85 |   %80 |
| Dal       | %80,63 |   %75 |

## Tarayıcı ve görsel denetim

Yerel Windows Chrome 158 üzerinde Playwright üretim senaryoları 8/8. Playwright WebKit üzerinde görev CRUD, mobil düzenleme, URL filtreleri ile ayarlar ve yedekleme 4/4. Firefox ikili dosya indirmesi tamamlanmadığı için çalıştırılamadı.

Axe, açık ve koyu temada 6 rota, görev oluşturma ve görev detayında toplam 16 tarama çalıştırdı. Yerel taramada WCAG 2.x A/AA etiketli ihlal görülmedi. Klavye odak dönüşü, Escape, fare ve klavye ile pano taşıma, dar ekran durum seçimi sınandı. Bu kapsam otomatik tarama ve ilgili klavye kontrolleriyle sınırlı.

320, 375, 390, 768, 1024, 1440 ve 1920 px genişlikte yedi rotada sayfa taşması ölçüldü. Üretim derlemesinin görselleri açılıp hizalama, kontrast, metin, grafik ve formlar incelendi. Masaüstünde görünen mobil filtre düğmesi, grafik çevresindeki çizgi ve filtre etiketinin seçim kutusuyla bağlantısı düzeltildi. Ubuntu Chromium'daki ilk axe koşusu, görev formu giriş animasyonunda kontrast buldu. Diyalog hareketi opaklığı değiştirmeden çalışacak şekilde güncellendi. [Beş teslim ekran görüntüsü](screenshots/README.md)

Klavye pano testi, dnd-kit yeni sürükleme bağlamını etkinleştirene ve kaynak sütunu işaretleyene kadar kullanıcıya görünür durumları bekler. Böylece bir sonraki ok tuşu, sensörün hazırlanmasından önce gönderilmez.

## Üretim performansı

Lighthouse 13.7.0, Chrome 158 headless, yerel üretim önizlemesinde Genel bakış rotası. Masaüstü konfigürasyonu ve varsayılan emüle mobil profil kullanıldı.

| Profil   | Performans | Erişilebilirlik | En iyi uygulamalar | SEO |    LCP | CLS |
| -------- | ---------: | --------------: | -----------------: | --: | -----: | --: |
| Masaüstü |        100 |             100 |                100 |  92 | 0,7 sn |   0 |
| Mobil    |         91 |             100 |                100 |  92 | 3,3 sn |   0 |

Ana JS parçası 400,39 kB (126,62 kB gzip). Recharts içeren Genel bakış parçası 335,15 kB (99,34 kB gzip). CSS 38,15 kB (11,74 kB gzip). Lighthouse, Genel bakış transferini 301 KiB ölçtü. Bu değerler laboratuvar ölçümleridir.

## Yayın

[Public GitHub kaynak kodu](https://github.com/emreedonmez/taskflow-workspace) · [Canlı GitHub Pages](https://emreedonmez.github.io/taskflow-workspace/) · [GitHub Actions](https://github.com/emreedonmez/taskflow-workspace/actions)

Netlify yapılandırması hazırdır. Bu çalışma ortamında Netlify kimlik bilgisi bulunmadığı için GitHub Pages kullanıldı. Canlı duman testi Pages iş akışında tarayıcıdan ana rotaları, dosyaları, görev CRUD ve yenilemeyi, özel proje rotasını ve mobil oluşturmayı denetler. Tarayıcıya özel proje rotalarında Pages SPA 404 belgesini kullanır ve uygulama projeyi yükler. Netlify 200 rewrite seçeneği için yayın kılavuzuna bakın. [Yayın adımları](deployment.md)
