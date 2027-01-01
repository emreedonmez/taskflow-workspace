# TaskFlow Workspace

[TaskFlow Teams’i aç](https://taskflow-teams.e-emreedonmez.workers.dev/) · [Ekip API sözleşmesi](https://github.com/emreedonmez/taskflow-api/blob/main/docs/teams.md)

İki tarayıcıda denemek için bir pano oluştur. Kişisel anahtarını sakla. Ekip menüsünden düzenleyici daveti oluşturup ikinci tarayıcıda katıl. Bir kartı taşı ve ilk tarayıcıda yenile. Deneme panosu yedi gün sonra silinir. Yalnızca örnek veri kullan. Yerel çalışma alanındaki veriler bu panoya aktarılmaz.

TaskFlow Workspace görevleri, projeleri ve ekip iş yükünü tarayıcıda yönetmek için yerel öncelikli bir uygulamadır.

[Canlı demo](https://emreedonmez.github.io/taskflow-workspace/) · [Mimari](docs/architecture.md) · [Testler](docs/test-report.md) · [English](README.md)

![TaskFlow Workspace üretim önizlemesi genel bakış ekranı](docs/screenshots/01-Overview-Desktop.png)

## Panoyu klavyeyle dene

1. Örnek verilerle açılan demoda **Pano** sayfasına geç. Devam eden bir görevin taşıma düğmesine Tab ile odaklan.
2. Boşluk tuşuna bas, sağ ok ile **Tamamlandı** sütununa geç ve yeniden boşluk tuşuna bas.
3. Genel bakıştaki tamamlanma oranını kontrol et. Sayfayı yenilediğinde kart aynı sütunda kalır.

Başka bir kartı aynı şekilde taşıyıp bırakmadan **Escape** tuşuna bas. Kart eski sütununda kalmalı, odak taşıma düğmesinde olmalı ve hareket geçmişi değişmemeli. Bir sorun görürsen [kullandığın tuşları ve tarayıcıyı bildir](https://github.com/emreedonmez/taskflow-workspace/issues/new?template=keyboard.yml).

Kayıtlar bu tarayıcıda saklanır. Başka bir cihaza geçmek için ayarlardan JSON yedeği al. Yedek yüklenirken bağlantılar ve biçim sürümü [doğrulanır](src/storage/workspaceStorage.js). Uygulama [TaskFlow API](https://github.com/emreedonmez/taskflow-api) bağlantısı gerektirmez.

## Özellikler

- Görev, proje ve ekip üyelerini oluştur, görüntüle, düzenle ve sil.
- Kartları pano sütunları arasında taşı, arama, sıralama ve birleştirilebilir filtreler kullan.
- Gerçek kayıtlardan tamamlanma oranını, yaklaşan teslimleri, etkinliği ve ekip iş yükünü izle.
- Türkçe veya İngilizce arayüz ve açık, koyu veya sistem teması kullan.
- JSON yedeğini indir ve önizlemeyle geri yükle. Görevleri CSV olarak dışa aktar.

## Yerel çalıştırma

Node.js **24.19.0**, npm ve Git gerekir. Tam bağımlılık sürümleri lockfile ile sabitlenir.

```sh
git clone https://github.com/emreedonmez/taskflow-workspace.git
cd taskflow-workspace
npm ci
npm run dev
```

Vite'ın yazdığı yerel URL'yi aç. Üretim için `npm run build` ve ardından `npm run preview` çalıştır.

## Mimari ve araçlar

React ve Vite, JavaScript ve JSX uygulamasını çalıştırır. React Router rotaları, Context ve reducer ortak durumu, Zod şemaları kayıt doğrulamasını, dnd-kit pano hareketini ve Recharts durum grafiğini yönetir. Arayüz Tailwind, özel CSS ve Lucide simgeleri kullanır.

```mermaid
flowchart LR
  Sayfa["React Router sayfaları"] --> Durum["Context ve reducer"]
  Durum --> Komut["Doğrulanan kayıt komutları"]
  Komut --> Depo["Sürümlü LocalStorage"]
  Durum --> Secici["Metrikler ve filtreler"]
  Secici --> Sayfa
```

İlk açılışta kurgusal örnek kayıtlar bulunur. Bir boş alan oluşturduğunda yeniden yükleme boş alanı korur. [Mimari](docs/architecture.md) · [Veri modeli](docs/data-model.md)

## Test ve yayın

```sh
npm run check
npx playwright install chromium
npm run test:e2e -- --project=chromium
npm audit --audit-level=moderate
```

Toplu kontrol lint, biçim, kapsam ve üretim derlemesini çalıştırır. Playwright ayrı çalışır. GitHub Actions, Ubuntu ve Windows kontrolleri ile Ubuntu Chromium testini yürütür. Netlify ayarları repoda bulunur. [Yayın adımları](docs/deployment.md)

## Yerel veri

Veri tarayıcı profiline ve site adresine bağlıdır. Aynı profile erişen kişiler kayıtları okuyabilir. Hesap ve senkronizasyon bulunmaz. Tek sekmede düzenle ve tarayıcı verisini silmeden önce yedek al. Başarısız yazmada kayıtlı veri korunur. [Güvenlik ve gizlilik](docs/security.md)

**Hazırlayan** Emre Dönmez

## Staj bağlamı

Emre Dönmez, projeyi TNC Group – Software Persona Yazılım / Kariyer Merkezi 20. Dönem iki aylık gönüllü stajının **Web Geliştirme ve JavaScript Proje Envanteri** çalışması olarak hazırladı. Dört çalışmadan ikincisidir. Uygulama TaskFlow API'den bağımsız çalışır.

[Canlı uygulama](https://emreedonmez.github.io/taskflow-workspace/) · [Resmî gereksinimler](docs/requirements-traceability.md) · [Test raporu](docs/test-report.md) · [Teslim kontrolü](docs/submission-checklist.md) · [Ekran görüntüleri](docs/screenshots/README.md) · [English](README.md)
