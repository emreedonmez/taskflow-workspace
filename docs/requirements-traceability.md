# Resmî gereksinim izlenebilirliği

| Yönerge                                  | Kaynak                                              | Kullanıcı işlemi ve kanıt                                              |
| ---------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| Modern JS çerçevesi ve kurulum           | package.json, vite.config.js                        | npm ci, npm run build                                                  |
| IDE ve proje yapısı                      | src/components, src/pages                           | Codex çalışma alanı ve Git kaynağı. Klasör adları opsiyonel.           |
| CSS                                      | src/styles/workspace.css                            | Tailwind ve özel CSS. Görsel denetim.                                  |
| Ekle                                     | src/components/Editors.jsx, src/domain/workspace.js | Yeni görev. Bileşen ve tarayıcı senaryosu.                             |
| Listele                                  | src/pages/Tasks.jsx                                 | Görevler rotası ve görev detayı. Tarayıcı senaryosu.                   |
| Güncelle                                 | src/components/Editors.jsx, src/domain/workspace.js | Görevi düzenle ve kaydet. Birim ve tarayıcı senaryosu.                 |
| Sil                                      | src/components/Editors.jsx, src/domain/workspace.js | Sil ve onayla. İptal ve yeniden yükleme senaryosu.                     |
| En az bir ekran görüntüsü                | docs/screenshots                                    | Yerel üretim derlemesinden PNG kanıtı.                                 |
| Public GitHub ve formda repo URL'si      | docs/submission-checklist.md                        | Public URL doğrulaması ve kullanıcının tek seferlik teslimi.           |
| Netlify veya muadili ve formda canlı URL | netlify.toml, docs/deployment.md                    | HTTPS canlı URL ve iç rota doğrulaması, ardından kullanıcının teslimi. |

Portföy kapsamı yerel veri bütünlüğü, pano, ekip ve proje CRUD, metrikler, iki dil, temalar, yedekleme, erişilebilirlik ve CI içerir. Gerçek çalıştırma durumu test raporunda ve teslim kontrol listesinde tutulur.
