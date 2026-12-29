# Statik yayın

## Netlify

1. [Netlify](https://app.netlify.com/) hesabında ücretsiz planla oturum aç.
2. **Add new project → Import an existing project → GitHub** yolundan GitHub uygulamasına yalnızca taskflow-workspace reposu için erişim ver.
3. Repo olarak emreedonmez/taskflow-workspace, production branch olarak main seç. Base directory boş, build command npm run build, publish directory dist. Bu ayarlar repodaki netlify.toml içinde. Node sürümü 24.19.0.
4. Yayını başlat. Gerçek netlify.app HTTPS adresini Overview sayfasından kopyala.
5. Yeni tarayıcı profilinde kök, /tasks ve /projects/da7af100-0000-4000-8000-000000000007 rotalarını adres çubuğundan aç ve yenile. Uygulamada test görevi oluştur, değiştir, sil ve depolamanın yenilemede korunduğunu doğrula.

Rewrite yalnızca dosya bulunmayan istekleri index.html'e 200 ile yönlendirir. Vite dosyaları, favicon, ilk tema scripti ve fontlar statik dosya olarak yüklenir. Gizli değişken veya backend gerekmez. [Netlify belgesi](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/)

## GitHub Pages alternatifi

**Settings → Pages → Build and deployment → GitHub Actions** seç. `npm run build:pages` uygulamayı `/taskflow-workspace/` altında yayımlamak için hazırlar. Bu derlemede proje bağlantıları `projects/?project=<UUID>` biçimindedir. Yenileme sırasında Pages, mevcut `projects/index.html` dosyasını HTTP 200 ile sunar. React Router kimliği okur ve mevcut tarayıcıdaki projeyi gösterir. Bağlantıyı başka bir tarayıcıya kopyalamak proje verisini taşımaz.

Örnek projelerin eski `projects/<UUID>` adresleri için de statik dosyalar üretilir. Daha önce kaydedilmiş kişisel proje adresleri, Pages’in 404 belgesi üzerinden açılabilir. Bu durumda Projeler listesinden güncel bağlantıyı al. Netlify derlemesinde doğrudan proje yolu ve SPA yönlendirmesi korunur. Site adresini değiştirirken veriyi JSON yedeğiyle taşı. [GitHub Pages belgesi](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
