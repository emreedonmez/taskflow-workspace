import { localDate } from '../domain/selectors.js';
import { applyCommand, defaultSettings, emptyWorkspace } from '../domain/workspace.js';

const team = [
  ['Deniz', 'Aydın', 'deniz.aydin', 'Ürün', 'Ürün Tasarımcısı'],
  ['Selin', 'Kaya', 'selin.kaya', 'Mühendislik', 'Frontend Geliştirici'],
  ['Mert', 'Arslan', 'mert.arslan', 'Mühendislik', 'Backend Geliştirici'],
  ['Ece', 'Yılmaz', 'ece.yilmaz', 'Mühendislik', 'Mobil Geliştirici'],
  ['Arda', 'Demir', 'arda.demir', 'Kalite', 'Test Mühendisi'],
  ['İpek', 'Çelik', 'ipek.celik', 'Ürün', 'Ürün Yöneticisi'],
];
const projects = [
  [
    'Web Sitesi Yenileme',
    'İçerik mimarisi, gezinme ve erişilebilir bileşenleri kapsayan web yenilemesi.',
    'forest',
  ],
  [
    'Backend Altyapısı',
    'API, veri geçişleri ve dağıtım altyapısı için güvenilirlik çalışmaları.',
    'blue',
  ],
  [
    'Mobil Deneyim',
    'Dar ekran ve dokunmatik etkileşimlere odaklanan ürün geliştirmeleri.',
    'amber',
  ],
  ['Kalite ve Sürüm', 'Sürüm öncesi test kapsamı, hata takibi ve yayın kontrol listesi.', 'rose'],
];
// Each row carries a title, its acceptance context, status, priority, employee and deadline offset.
const briefs = [
  [
    [
      'Gezinme yapısını sadeleştir',
      'En çok kullanılan sayfaları ilk seviyeye taşı ve ikincil bağlantıları grupla.',
      2,
      1,
      0,
      -8,
    ],
    [
      'Ana sayfa bileşenlerini çıkar',
      'Başlık, içerik ve çağrı alanlarını yeniden kullanılabilir bileşenlere ayır.',
      2,
      2,
      1,
      -6,
    ],
    [
      'Yönlendirme haritasını tamamla',
      'Eski sayfaların yeni hedeflerini içerik ekibiyle doğrula.',
      1,
      3,
      5,
      -2,
    ],
    [
      'Klavye odağını gözden geçir',
      'Gezinme ve iletişim formu için odak sırasını klavyeyle kontrol et.',
      1,
      2,
      4,
      1,
    ],
    [
      'İçerik kartlarını uyumlu yap',
      'Uzun başlıklar ve küçük ekranlarda kartların düzenini doğrula.',
      1,
      1,
      1,
      3,
    ],
    [
      'Boş arama durumunu tasarla',
      'Sonuç yokken arama terimini değiştirmeyi kolaylaştıran bir durum hazırla.',
      0,
      1,
      0,
      5,
    ],
    [
      'Görsel boyutlarını optimize et',
      'Ana sayfanın görsellerini uygun boyutlarda yeniden dışa aktar.',
      0,
      0,
      1,
      8,
    ],
    [
      'İçerik revizyonunu planla',
      'Yayın öncesi son onay sahiplerini ve gözden geçirme tarihlerini belirle.',
      0,
      0,
      5,
      null,
    ],
  ],
  [
    [
      'Şema geçişi provası',
      'Mevcut kayıtları koruyarak boş ve dolu ortamlarda geçişi doğrula.',
      2,
      2,
      2,
      -13,
    ],
    [
      'Sağlık uç noktasını tanımla',
      'Liveness ve readiness kontrollerinin döndürdüğü alanları belgeye ekle.',
      2,
      1,
      2,
      -10,
    ],
    [
      'İstek günlüklerini standartlaştır',
      'Hata tanılaması için istek kimliği ve süre alanlarını tutarlı hale getir.',
      2,
      1,
      2,
      -7,
    ],
    [
      'Yedekleme prosedürünü doğrula',
      'Test veritabanının alınan yedekten başarıyla döndüğünü kontrol et.',
      1,
      2,
      2,
      2,
    ],
    [
      'Sorgu indekslerini incele',
      'En sık kullanılan filtrelerin sorgu planını ve indeks ihtiyacını incele.',
      0,
      2,
      2,
      6,
    ],
    [
      'Yapılandırma örneklerini güncelle',
      'Gerekli değişkenler için güvenli örnek değerleri ve açıklamaları yaz.',
      0,
      0,
      null,
      10,
    ],
    [
      'API hata sözlüğünü düzenle',
      'Kullanıcıya dönülebilecek hata kodlarını kısa açıklamalarla eşleştir.',
      0,
      1,
      5,
      null,
    ],
    [
      'Sürüm geçiş notlarını yaz',
      'Geri dönüş adımlarını ve geçiş sırasında doğrulanacak metrikleri ekle.',
      2,
      1,
      4,
      -3,
    ],
  ],
  [
    [
      'Mobil gezinmeyi yeniden düzenle',
      'Küçük telefon ekranlarında birincil eylemleri başparmak erişimine al.',
      2,
      2,
      3,
      -9,
    ],
    [
      'Dokunma hedeflerini büyüt',
      'Liste işlemleri ve seçim kutularında dokunma alanlarını ölç.',
      2,
      1,
      3,
      -5,
    ],
    [
      'Küçük ekran formunu test et',
      'Sanal klavye açıkken kaydetme ve hata mesajlarının erişimini kontrol et.',
      1,
      2,
      3,
      1,
    ],
    [
      'Liste kartlarını sadeleştir',
      'Başlığı, durumu ve teslim tarihini tek bakışta okunur hale getir.',
      1,
      1,
      0,
      4,
    ],
    [
      'Tarih seçiciyi doğrula',
      'Yerel tarih biçimlerini Android ve iOS ekranlarında karşılaştır.',
      0,
      1,
      4,
      7,
    ],
    [
      'Çevrimdışı açılışı incele',
      'Ağ kesildiğinde yerel kayıt ekranında gözlenen davranışı belgele.',
      0,
      2,
      3,
      9,
    ],
    [
      'Küçük ekranda filtreleri düzenle',
      'Filtreleri üst üste yığmadan arama ve durum seçimini erişilebilir kıl.',
      0,
      1,
      1,
      11,
    ],
    [
      'Boş liste metinlerini güncelle',
      'İlk kullanımda nereye dokunulacağını açıklayan kısa arayüz metinleri yaz.',
      0,
      0,
      null,
      null,
    ],
  ],
  [
    [
      'Sürüm kontrol listesini hazırla',
      'Kritik akışlar, yayın kontrolleri ve geri dönüş adımlarını listele.',
      2,
      1,
      5,
      -8,
    ],
    [
      'Temel görev akışını otomatikleştir',
      'Oluşturma, düzenleme ve yeniden yükleme adımlarını tarayıcıda doğrula.',
      2,
      2,
      4,
      -6,
    ],
    [
      'Hata mesajlarını doğrula',
      'Boş alan ve yanlış tarih girişlerinde anlaşılır geri bildirim denetle.',
      2,
      1,
      4,
      -2,
    ],
    [
      'Kontrast bulgularını düzelt',
      'Açık ve koyu temada düşük kontrastlı ikincil metinleri düzelt.',
      1,
      3,
      0,
      -1,
    ],
    [
      'Sürüm adayını doğrula',
      'Temiz ortamda bağımlılıkları kur ve üretim önizlemesinde duman testi yap.',
      1,
      3,
      4,
      2,
    ],
    [
      'Yayın notlarını hazırla',
      'Kullanıcıyı etkileyen değişiklikleri ve bilinen sınırlamaları özetle.',
      0,
      1,
      5,
      4,
    ],
    [
      'Son erişilebilirlik taramasını çalıştır',
      'Formlar ve veri tablolarında otomatik tarama ile klavye testini tekrarla.',
      0,
      2,
      4,
      5,
    ],
    [
      'Örnek veriyi gözden geçir',
      'Demo kayıtlarının gerçek kişi veya kurum bilgisi içermediğini denetle.',
      0,
      0,
      null,
      null,
    ],
  ],
];
const status = ['pending', 'in_progress', 'completed'];
const priority = ['low', 'medium', 'high', 'urgent'];

export function demoWorkspace(settings = defaultSettings, today = new Date()) {
  let sequence = 0;
  const uuid = () => 'da7af100-0000-4000-8000-' + String(++sequence).padStart(12, '0');
  let state = emptyWorkspace(settings);
  const offset = (days) => {
    const date = new Date(today);
    date.setDate(date.getDate() + days);
    return date;
  };
  const run = (kind, input, days = -30) => {
    state = applyCommand(state, { kind, input, now: offset(days).toISOString(), uuid });
  };
  for (const [firstName, lastName, email, department, jobTitle] of team) {
    run('employee.save', {
      firstName,
      lastName,
      email: email + '@example.com',
      department,
      jobTitle,
    });
  }
  for (const [index, [name, description, color]] of projects.entries()) {
    run('project.save', {
      name,
      description,
      color,
      status: index === 3 ? 'planned' : 'active',
      startDate: localDate(offset(-21 + index * 3)),
      dueDate: localDate(offset(10 + index * 7)),
    });
  }
  for (const [group, rows] of briefs.entries()) {
    for (const [
      position,
      [title, description, phase, importance, person, deadline],
    ] of rows.entries()) {
      run(
        'task.save',
        {
          title,
          description,
          status: status[phase],
          priority: priority[importance],
          assigneeId: state.employees[person]?.id ?? null,
          projectId: state.projects[group].id,
          dueDate: deadline === null ? null : localDate(offset(deadline)),
        },
        position - rows.length - group * 2,
      );
    }
  }
  state.activities.sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt) || b.taskNumber - a.taskNumber,
  );
  state.activities = state.activities.slice(0, 12);
  return state;
}
