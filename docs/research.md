# Araştırma ve kararlar

9 Aralık 2026. Yerel iki sayfalık **Web Geliştirme; Javascript Proje Yönergesi** incelendi. React ve Tailwind, dört CRUD işlemi, gerçek ekran görüntüsü, public GitHub ve Netlify veya muadili temel gereksinimler. LocalStorage ve klasör isimleri opsiyonel. Puan tablosu verilmemiş.

TaskFlow API README, OpenAPI ve veri modeli salt okunur incelendi. Görev durumları, öncelikler, UUID ilişkileri ve silme kısıtları ortak terminolojiye temel oldu. Workspace statik ve tarayıcı içidir. [TaskFlow API](https://github.com/emreedonmez/taskflow-api)

İlk örnek React ve Vite ile Node destekli yapılacaklar listesi. Remix örneği LocalStorage ve uzak API kullanıyor. Bu projede iki örnekten CRUD kapsamı incelendi, kod veya arayüz alınmadı. Netlify örnek URL'sine bu oturumda erişilemedi. [React örneği](https://github.com/ylcnsonur/web-gelistirme-js-sample) · [Remix örneği](https://github.com/ylcnsonur/remix-framework-project) · [Örnek dağıtım](https://dnm11remix.netlify.app/)

Linear'ın iş akışı odağı pano ve liste eşlemesini, Attio'nun yapılandırılmış kayıt yaklaşımı filtrelenen ilişkileri, Things'in zaman odağı yaklaşan tarihlerin konumunu şekillendirdi. [Linear](https://linear.app/) · [Attio](https://attio.com/) · [Things](https://culturedcode.com/things/)

- Saf reducer ve tek store üzerinden güncelleme. Tarayıcı geçmişine bağlı filtreler. [React](https://react.dev/reference/react/useReducer) · [React Router](https://reactrouter.com/start/declarative/routing)
- Vite üretim derlemesi ve Tailwind Vite eklentisi. Tailwind 4 modern tarayıcı özelliklerini kullanır, IE hedeflenmez. [Vite](https://vite.dev/guide/) · [Tailwind kurulumu](https://tailwindcss.com/docs/installation/using-vite) · [Uyumluluk](https://tailwindcss.com/docs/compatibility)
- Origin'e bağlı LocalStorage, kontrollü yazma hatası ve kullanıcı kontrollü geri yükleme. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- Pano sürükleme için dnd-kit sensörleri, ayrıca yerel durum seçicisi. [dnd-kit](https://dndkit.com/legacy/introduction/getting-started/)
- İzole Playwright bağlamları ve rol tabanlı tarayıcı doğrulaması. [Playwright](https://playwright.dev/docs/best-practices)
- SPA yönlendirmesi için var olan dosyaları koruyan 200 rewrite. [Netlify](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/)

Node 24.19.0 yerel çalışma zamanıdır. Tam sürümler ve çözülmüş eş bağımlılıklar package-lock.json'da sabitlenir.
