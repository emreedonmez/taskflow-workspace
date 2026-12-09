# Veri modeli

| Kayıt          | Alanlar ve kurallar                                                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WorkspaceState | schemaVersion, tasks, projects, employees, activities, settings ve nextTaskSequence                                                                               |
| Task           | UUID, kalıcı number, başlık, açıklama, durum, öncelik, opsiyonel proje ve çalışan UUID'leri, teslim tarihi, oluşturma ve güncelleme anı, opsiyonel tamamlanma anı |
| Project        | UUID, ad, açıklama, durum, sabit paletten opsiyonel renk, başlangıç ve teslim tarihi, zaman damgaları                                                             |
| Employee       | UUID, ad, soyad, benzersiz küçük harf e-posta, departman, unvan, isActive, zaman damgaları                                                                        |
| Activity       | UUID, görev UUID'si veya silme için null, görünen görev numarası, o andaki başlık, eylem, UTC zaman damgası                                                       |

Görev durumları pending, in_progress ve completed. Öncelikler low, medium, high ve urgent. Proje durumları planned, active, completed ve archived. Başlık sınırı 120, açıklama 1500, proje adı 70, kişi adları 50, e-posta 160, departman 70, unvan 80 karakter. Tür başına en çok 1000 kayıt, en güncel 150 görev etkinliği ve 4 MiB JSON yedeği. Tarayıcı daha erken kota uygulayabilir.

Görev numarası workspace içinde monoton artar. Silme numarayı geri vermez. Alanın sıfırlanması ve başka bir yedeğin yüklenmesi kendi numara dizisini getirir. Görev silme önce bağlı günlüğü kaldırır, sonra kimliği null olan tek bir silme olayı ekler. Arşivleme ya da pasifleştirme önceki bağlantıyı korur. İlişkili görevler varsa proje veya çalışan silinemez.

Teslim tarihi YYYY-MM-DD biçiminde saatsiz takvim tarihidir. Tamamlanmamış ve tarihi bugün öncesinde olan görev gecikmiştir. Bugün tarayıcının yerel saat dilimindeki tarihtir. Zaman damgaları UTC ISO biçimini kullanır. Tamamlama anı görev yeniden açıldığında silinir. İlerleme en yakın tam yüzdeye yuvarlanır, sıfır görev için %0 gösterilir.

Anahtar taskflow-workspace:v1. Sürüm 0 geçişi v1 ile aynı kayıt alanlarını bekler ve eksik ayarları ve sıra sayacını doldurur. Bilinmeyen sürümler ve bozuk girişler reddedilir. Türkçe arama NFC normalizasyonu ve tr-TR küçük harf kurallarını kullanır. İngilizce arama en-US kullanır. Arama aksanları ve noktalı/noktasız I farkını korur.
