# Geliştirme planı

1. Yönerge ve referansları incele, kapsamı ve kabul ölçütlerini kaydet.
2. Vite ve React temeli, sürümlü model, yerel veri, rota iskeleti ve iki dil.
3. Görev CRUD, detay paneli ve URL filtreleri.
4. Kanban, proje ve ekip CRUD, türetilmiş metrikler ve etkinlik.
5. Ayarlar, JSON geri yükleme, CSV, dar ekran ve klavye akışları.
6. Birim, bileşen ve tarayıcı testleri, kontrast, görsel kanıt ve ölçüm.
7. CI, Netlify yapılandırması, teslim kılavuzu ve temiz klon denetimi.

## Başlangıç mimarisi

React Router sayfaları tek bir Context içindeki sürümlü WorkspaceState'i kullanır. Saf komutlar görev, proje ve çalışan tablolarını, etkinliği ve sıracı tutarlı günceller. Saklama adaptörü Zod ve ilişkisel doğrulama uygular. Seçiciler filtre, durum kırılımı, ilerleme ve iş yükünü hesaplar.

Görev ekranı ve pano aynı detay panelini açar. Atanabilir projeler ve kişiler formlarda filtrelenir. İçe aktarma, dosyayı doğruladıktan sonra kayıt sayılarını gösterir ve açık onay alır.

225 px kenar çubuğu, ince üst çubuk, sıcak nötr zemin, orman yeşili ve Manrope ile kurulur. Genel bakışta durum ve tarih kararları öne çıkar. Geniş tablolar küçük ekranda görev kartlarına dönüşür. Pano dar ekranda tek durum seçicisi sunar.
