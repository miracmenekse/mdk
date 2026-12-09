# MDK (MM Development Kit)

Amaç: Claude planlar, OpenCode (Go aboneliği modelleriyle) geliştirir; kalite kapıdan geçerek garanti edilir.
Bu plan bu aracın kendi canlı kontrol panelini ve etki görünümünü yapar.

Yürütücü: opencode
Modeller: opencode/deepseek-v4.1-flash-free, opencode/mimo-v2.6-flash-free
Görev kod: opencode/deepseek-v4.1-flash-free, opencode/mimo-v2.6-flash-free
Görev tasarim: opencode/deepseek-v4.1-flash-free
Görev persona: agy/gemini-4-carbon-medium, agy/gemini-4-hydrogen-medium
Görev kapi: opencode/deepseek-v4.1-flash-free
Görev inceleme: opencode/deepseek-v4.1-flash-free
Görev eskale: opencode/mimo-v2.6-flash-free
Görev mekanik: opencode/deepseek-v4.1-flash-free
Görev arastirma: opencode/deepseek-v4.1-flash-free
Görev hakem: opencode/deepseek-v4.1-flash-free
Görev karar: opencode/deepseek-v4.1-flash-free

Bütçe: 300000
Model politikası: sabit
Kabul onayı: zorunlu

Kurallar (tüm adımlar için):
- Kapı dosyalarına (`test/`, `*.test.*`) ve `PLAN.md`'ye dokunma; çalıştırıcı bunu tespit eder ve denemeyi geçersiz sayar.
- Yalnızca Node yerleşik modülleri; bağımlılık yok, ağ yok, dış CDN yok. ES modül (`.mjs`). Tek ağ istisnası: `mdk-radar.mjs` `gh api` çağırır (Epic 27); panel, testler ve diğer koşturucular ağa çıkmaz.
- `*.test.mjs` dosyaları Claude'un yazdığı kapılardır: DEĞİŞTİRME, sadece geçir.
- Panel sunucusu yalnızca `127.0.0.1`'e bağlanır.
- Proje kökü = çalışma dizini; yollar buna göre.

Biçim: `PLAN.md` adımları (arayüzde Story) `- [ ] N. Başlık` satırıdır; altındaki `- Kapı:`, `- Kabul:`, `- Yürütücü:`, `- Etki:`, `- Değer:` satırları alanlardır. `- Kabul:` işin bitmiş sayılma koşullarıdır: teknik olmayan kişinin okuyacağı dille, `;` ile ayrılmış; her yeni story'de yazılır (Epic 30). `## Epic <no> — <ad>` başlığı bir Epic'tir (eski `## Faz …` başlıkları da Epic sayılır); başlığın altında, ilk adımdan önce Epic alanları gelir: `- Durum: analiz|tasarim|gelistirme`, `- Tartışma: epic/<no>`, `- Etki:`, `- Figma:`, `- Onay: evet`. Epic alanlarını elle değil `node mdk-epic.mjs` ile yaz.

## Panel
- [x] 1. PLAN.md ayrıştırıcı
  - Kapı: `node panel/plan.test.mjs`
- [x] 2. Durum birleştirici
  - Kapı: `node panel/durum.test.mjs`
- [x] 3. Canlı sunucu
  - Kapı: `node panel/sunucu.test.mjs`
- [x] 4. Arayüz
  - Kapı: `node panel/arayuz.test.mjs`
## Etki görünümü
- [x] 5. Etki taslağı örneği
  - Kapı: `node etki/ornek.test.mjs`
- [x] 6. Maliyet tahmini ve etki listesi
  - Kapı: `node panel/etki.test.mjs && node panel/durum.test.mjs`
- [x] 7. Etki sekmesi
  - Kapı: `node panel/arayuz.test.mjs etki && node panel/sunucu.test.mjs`
## Süreç
- [x] 8. BA/PM bakışı becerisi
  - Yürütücü: claude
  - Kapı: `test -f ~/.claude/skills/ba-pm-bakis/SKILL.md && test -f personalar.md`
## Karar notu: Geçmiş görünümü (ba-pm-bakis ile üretildi, 2026-10-17)
## Çalıştırıcı sertleştirme
- [x] 9. Çoklu kapı
  - Yürütücü: kodcu
  - Kapı: `bash test/mdk-adim.test.sh temel coklu`
- [x] 10. Taslak onayı zorunluluğu
  - Yürütücü: kodcu
  - Kapı: `bash test/mdk-adim.test.sh temel coklu onay`
- [x] 11. Süreç grubu, süre sınırı ve başarısızlık nedeni
  - Yürütücü: kodcu
  - Kapı: `bash test/mdk-adim.test.sh temel coklu onay neden sure yanit_yok`
- [x] 12. Token bütçesi
  - Yürütücü: kodcu
  - Kapı: `bash test/mdk-adim.test.sh temel coklu onay neden sure yanit_yok butce butce_ok`
- [x] 13. SORUN.md ve model sırası
  - Yürütücü: kodcu
  - Kapı: `bash test/mdk-adim.test.sh temel coklu onay neden sure yanit_yok butce butce_ok sorun once`
## Veri ve araçlar
- [x] 14. Ayrıştırıcıda çoklu kapı, bütçe ve onay
  - Kapı: `node panel/plan.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 15. Kayıt aracı (kodcu satırları ve inceleme sonucu)
  - Kapı: `node test/kayit.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 16. Durum: yürütücü bazlı model tablosu ve incelemeler
  - Kapı: `node panel/durum.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 17. Geçmiş verisi
  - Kapı: `node panel/gecmis.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 18. Karşılaştırma tablosu
  - Kapı: `node test/karsilastir.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 19. Panel başlat/durdur betiği
  - Kapı: `bash test/mdk-panel.test.sh`
  - Kapı: `bash test/hepsi.sh`
- [x] 20. Kapı denetleyici
  - Kapı: `node test/kapi-denetle.test.mjs`
  - Kapı: `bash test/hepsi.sh`
## Panel arayüzü
- [x] 21. Çizim modülü ve ekran görüntüsü hataları
  - Kapı: `node panel/ciz.test.mjs`
  - Kapı: `node panel/arayuz.test.mjs`
  - Kapı: `node panel/sunucu.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 22. Adım geçmişi görünümü
  - Etki: etki/gecmis.html
  - Onay: evet (kullanıcının 2026-10-17 "tamamını yap, bitene kadar durma" talimatına dayanır; taslak etki/gecmis.html teslim turunda kullanıcı tarafından gözden geçirilecek)
  - Değer: 5
  - Kapı: `node panel/gecmis-ui.test.mjs`
  - Kapı: `node panel/ciz.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 23. Model tablosu ve etki çubuğu
  - Kapı: `node panel/modeller-ui.test.mjs`
  - Kapı: `node panel/ciz.test.mjs`
  - Kapı: `bash test/hepsi.sh`
## Ekran görüntüsünden bulunanlar (2026-10-17, gerçek tarayıcı)
- [x] 27. Adım satırı düzeni
  - Yürütücü: kodcu
  - Kapı: `node panel/duzen.test.mjs`
  - Kapı: `node panel/ciz.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 28. Kayıt aracı durum.json'u günceller
  - Yürütücü: kodcu
  - Kapı: `node test/kayit-durum.test.mjs`
  - Kapı: `node test/kayit.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 29. Açık ayrıntılar canlı güncellemede korunur
  - Yürütücü: kodcu
  - Kapı: `node panel/acik.test.mjs`
  - Kapı: `node panel/gecmis-ui.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 30. Etki taslağı: önce ve sonra ayrı gösterilir
  - Yürütücü: kodcu
  - Kapı: `node panel/etki-goster.test.mjs`
  - Kapı: `node panel/ciz.test.mjs`
  - Kapı: `node panel/sunucu.test.mjs`
  - Kapı: `bash test/hepsi.sh`
## Süreç (Claude)
- [x] 24. İnceleme kayıtları ve karşılaştırma verisi
  - Yürütücü: claude
  - Kapı: `test "$(grep -c '"tur":"inceleme"' metrikler.jsonl)" -ge 10`
- [x] 25. Personaları ve süreç belgelerini güncelle
  - Yürütücü: claude
  - Kapı: `grep -q 'Çıktı biçimi' personalar.md && grep -q 'önermeyeceği' personalar.md`
- [x] 26. Uçtan uca doğrulama
  - Yürütücü: claude
  - Kapı: `bash test/hepsi.sh && node kapi-denetle.mjs`
## Personalar v2: iş alanına göre kart paketleri
### Faz 1: kartlar
- [x] 31. Persona denetçisi
  - Kapı: `node test/persona-denetle.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 32. Kart biçimi ve proje-gelistirme paketi
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `test "$(node persona-denetle.mjs --sayim | grep -c '^proje-gelistirme/')" -ge 4`
  - Kapı: `node persona-denetle.mjs --sayim | grep -q 'proje-gelistirme/Kapıyı kandıran yürütücü'`
  - Kapı: `! grep -q 'Acelesi olan saha' personalar.md`
- [x] 33. Sunum paketi
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `test "$(node persona-denetle.mjs --sayim | grep -c '^sunum/')" -ge 3`
- [x] 34. Araştırma paketi
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `test "$(node persona-denetle.mjs --sayim | grep -c '^arastirma/')" -ge 3`
- [x] 35. Karar günlüğü ve seçim kuralı
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `node persona-denetle.mjs --sayim | grep -q 'proje-gelistirme/Minimalist ürün tasarımcısı: kullanım 1, kazanma 1'`
  - Kapı: `node persona-denetle.mjs --sayim | grep -q 'proje-gelistirme/Denetçi / güvenlik: kullanım 1, kazanma 0'`
  - Kapı: `grep -q 'Seçim kuralı' personalar.md`
- [x] 36. Canlı deneme 1: UI ve akış kararı
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `grep -q 'Durum: denendi' personalar.md`
  - Kapı: `test "$(grep -c '^| 2026-' personalar.md)" -ge 2`
  - Kapı: `grep -Eq '^Sonuç: (doğrulandı|çürüdü)' PLAN.md`
  - Kapı: `grep -Eq 'Harcanan token: [0-9]+k' PLAN.md`
- [x] 37. Kapı yazımı: geçmişe karşı deneme
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `grep -Eq 'Boşluk bulunan kapı: [0-3]/3' PLAN.md`
  - Kapı: `test "$(grep -c '^Sonuç: ' PLAN.md)" -ge 2`
- [x] 38. Plan bölme: geçmişe karşı deneme
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `test "$(grep -c '^Sonuç: ' PLAN.md)" -ge 3`
  - Kapı: `grep -q '^## Karar notu: Persona denemesi 3' PLAN.md`
- [x] 39. Belgeler ve bellek
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `! grep -q "9'dan devam" CLAUDE.md`
  - Kapı: `grep -q 'persona-denetle' ~/.claude/skills/ba-pm-bakis/SKILL.md`
  - Kapı: `bash test/hepsi.sh`
- [x] 40. Araştırma sekmesi
  - Kapı: `node panel/arastirma.test.mjs`
  - Kapı: `node panel/arayuz.test.mjs etki && node panel/sunucu.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 41. Güven etiketli sayılar (model tablosu)
  - Etki: etki/guven.html
  - Onay: evet
  - Değer: 4
  - Kapı: `node panel/guven.test.mjs`
  - Kapı: `node panel/durum.test.mjs && node panel/modeller-ui.test.mjs && node panel/arayuz.test.mjs etki`
  - Kapı: `bash test/hepsi.sh`
## Karar notu: Persona denemesi 1 (adım 36; 1. tur Claude alt ajanlarıyla yarım, 2. tur OpenCode ile tamam)
- Dikkati dağınık kullanıcı: satır tek hüküm mü söylesin (gerçekte kim bitirdi), her denemenin dökümü mü; ayrıntı isteyene saklı.
- Bakımı yapacak geliştirici: tek `metrikler.jsonl` okumasıyla ucuza türetilen "son geçen yürütücü" mü, her satırda ayrı hesaplanıp test edilecek "deneme geçmişi" mi.
- Denetçi / güvenlik: planlanan yürütücüyü tek başına göstermek mi (gerçeği yansıtmaz, geri izlenemez), fiilî yürütücü ve deneme geçmişini satırda kayıtlı tutmak mı (izlenebilir, kalabalık).
Harcanan token: 0k Claude (ücretsiz modellerde 35k; Claude yalnız birleştirdi), süre ~10 dk (süre aşımı kartı bekletti).
Sonuç: doğrulandı (≥2 eksen; Claude maliyeti 107k → 0). Not: 3 karttan 1'i kota yüzünden düştü; kota sessizken tur ~10 dk sürer, `PERSONA_SURE` kısaltılabilir.
## Karar notu: Persona denemesi 2 (adım 37, 2026-10-27, persona-tur.sh)
Boşluk bulunan kapı: 2/3
Harcanan token: 0k Claude (ücretsiz modellerde 255k: 18k + 141k + 95k), süre ~6 dk.
Sonuç: doğrulandı (2/3 ≥ 2/3). Not: kart 25'te "hayır" dedi; kartın evet/hayır hükmü değil, önerdiği güçlendirme ve Claude'un sınaması güvenilir.
## Karar notu: Persona denemesi 3 (adım 38, 2026-10-27, persona-tur.sh)
Harcanan token: 0k Claude (ücretsiz modelde 27k), süre ~4 dk.
Sonuç: çürüdü (plandaki varsayım çürüdü: 9 ve 22 büyüklük yüzünden değil kota yüzünden zorlandı, ve UYARI'ya değecek isabette bir ölçüt yok; persona akışı ise çalıştı).
## Karar notu: Persona denemesi 4 (adım 60, 2026-10-27, persona-tur.sh, alan: arastirma)
Harcanan token: 0k Claude (ücretsiz modelde 56k), süre ~6 dk.
Sonuç: doğrulandı (3 geçerli kart, 3 ayrı eksen; üçü aynı sonuca vardı, güvenli taban. Kartlardan biri sayısal iddiada yanıldı, Claude sınaması yakaladı.)
## Karar notu: Persona denemesi 5 (adım 61, 2026-10-27, persona-tur.sh, alan: sunum)
Harcanan token: 0k Claude (ücretsiz modelde 55k), süre ~6 dk.
Sonuç: doğrulandı (3 geçerli kart, 3 ayrı eksen; 6 seçenek, mentör kartı diğerlerinin önermediği "sonraki adımları çıkar" seçeneğini getirdi.)
- [x] 42. Adım geçmişinde güven: sessizlik ayrı, gerçek yürütücü
  - Bütçe: 300000
  - Kapı: `node panel/gecmis-guven.test.mjs`
  - Kapı: `node panel/gecmis-ui.test.mjs && node panel/guven.test.mjs && node panel/modeller-ui.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 43. "Sadece sorunlu" süzgeci çalışmamış adımları gizlemesin
  - Bütçe: 300000
  - Kapı: `node panel/suzgec.test.mjs`
  - Kapı: `node panel/gecmis-ui.test.mjs && node panel/gecmis-guven.test.mjs && node panel/arayuz.test.mjs etki`
- [x] 44. Gerçek token ve tasarruf kartı (opencode.db)
  - Etki: etki/telemetri.html
  - Onay: evet
  - Değer: 5
  - Bütçe: 300000
  - Kapı: `node panel/telemetri.test.mjs`
  - Kapı: `node panel/durum.test.mjs && node panel/guven.test.mjs && node panel/arayuz.test.mjs etki && node panel/sunucu.test.mjs`
- [x] 45. Model × adım matrisi
  - Etki: etki/matris.html
  - Onay: evet
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node panel/matris.test.mjs`
  - Kapı: `node panel/durum.test.mjs && node panel/guven.test.mjs && node panel/arayuz.test.mjs etki && node panel/sunucu.test.mjs`
- [x] 46. KPI şeridi ve sekmeler
  - Etki: etki/sekmeler.html
  - Onay: evet
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node panel/sekme.test.mjs`
  - Kapı: `node panel/arayuz.test.mjs etki && node panel/sunucu.test.mjs && node panel/arastirma.test.mjs && node panel/telemetri.test.mjs && node panel/matris.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 47. Claude harcaması (Claude Code oturum dosyalarından)
  - Etki: etki/claude.html
  - Onay: evet
  - Değer: 5
  - Bütçe: 300000
  - Kapı: `node panel/claude.test.mjs`
  - Kapı: `node panel/sekme.test.mjs && node panel/telemetri.test.mjs && node panel/durum.test.mjs && node panel/arayuz.test.mjs etki && node panel/sunucu.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 48. Depo durumu (sürüm, yayımlanmamış K'ler, CI, yerel) ve projeye süzülmüş token
  - Etki: etki/depo.html
  - Onay: evet
  - Değer: 5
  - Bütçe: 300000
  - Kapı: `node panel/depo.test.mjs`
  - Kapı: `node panel/sekme.test.mjs && node panel/telemetri.test.mjs && node panel/durum.test.mjs && node panel/arayuz.test.mjs etki && node panel/sunucu.test.mjs && node panel/matris.test.mjs`
- [x] 49. Matris yatay kaydırma
  - Etki: etki/matris-kaydir.html
  - Onay: evet
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node panel/matris-kaydir.test.mjs && node panel/matris.test.mjs`
- [x] 50. Sayı biçimi ve hüküm etiketi
  - Etki: etki/sayi-bicimi.html
  - Onay: evet
  - Değer: 2
  - Bütçe: 300000
  - Kapı: `node panel/sayi-bicimi.test.mjs && node panel/modeller-ui.test.mjs && node panel/gecmis-ui.test.mjs`
- [x] 51. Depo: yalnız anlamlı kutular, tekrarsız commit listesi
  - Etki: etki/depo-sade.html
  - Onay: evet
  - Değer: 3
  - Bütçe: 300000
  - Kapı: `node panel/depo-sade.test.mjs && node panel/depo.test.mjs`
- [x] 52. Dar ekran: sıkı KPI ve tek satır sekme
  - Etki: etki/dar-ekran.html
  - Onay: evet
  - Değer: 3
  - Bütçe: 300000
  - Kapı: `node panel/dar-ekran.test.mjs && node panel/sekme.test.mjs`
- [x] 53. Etki sekmesi: biten adımların taslakları
  - Etki: etki/etki-gecmis.html
  - Onay: evet
  - Değer: 3
  - Bütçe: 300000
  - Kapı: `node panel/etki-gecmis.test.mjs && node panel/etki.test.mjs && node panel/arayuz.test.mjs etki`
- [x] 54. Akış: açık adımlar üstte, biten bölümler katlı
  - Etki: etki/akis-katli.html
  - Onay: evet
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node panel/akis-katli.test.mjs && node panel/gecmis-ui.test.mjs && node panel/suzgec.test.mjs && node panel/ciz.test.mjs`
- [x] 55. Maliyet dengesi kartı
  - Etki: etki/denge.html
  - Onay: evet
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node panel/denge.test.mjs`
- [x] 56. Araştırma: yapılan önerilere rozet
  - Etki: etki/arastirma-yapildi.html
  - Onay: evet
  - Değer: 2
  - Bütçe: 300000
  - Kapı: `node panel/arastirma-yapildi.test.mjs && node panel/arastirma.test.mjs`
- [x] 57. Etki krokisi tıklanınca büyür
  - Etki: etki/kroki-buyut.html
  - Onay: evet
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node panel/kroki-buyut.test.mjs && node panel/etki-gecmis.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 58. Persona turu betiği
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `bash test/persona-tur.test.sh`
  - Kapı: `node persona-denetle.mjs`
- [x] 59. Persona turunda sessiz modeli erken atla
  - Değer: 3
  - Bütçe: 300000
  - Kapı: `bash test/persona-tur.test.sh`
  - Kapı: `bash test/hepsi.sh`
- [x] 60. Araştırma alanını gerçek kararla dene
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `grep -A1 '^## Alan: arastirma' personalar.md | grep -q 'Durum: denendi'`
  - Kapı: `grep -q '^## Karar notu: Persona denemesi 4' PLAN.md`
- [x] 61. Sunum alanını gerçek kararla dene
  - Yürütücü: claude
  - Kapı: `node persona-denetle.mjs`
  - Kapı: `grep -A1 '^## Alan: sunum' personalar.md | grep -q 'Durum: denendi'`
  - Kapı: `grep -q '^## Karar notu: Persona denemesi 5' PLAN.md`
- [x] 62. Ücretsiz kota dolunca modeli hemen bırak
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `bash test/mdk-adim.test.sh kota`
  - Kapı: `bash test/hepsi.sh`
- [x] 63. Karar modülü
  - Değer: 3
  - Bütçe: 300000
  - Kapı: `node panel/karar.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 64. Sunucuda karar rotası
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node panel/karar-sunucu.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 65. Karar izleyici betiği
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node test/karar-bekle.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 66. Durumda karar bilgisi
  - Değer: 3
  - Bütçe: 300000
  - Kapı: `node panel/karar-durum.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 67. Etki kartında karar formu
  - Değer: 4
  - Bütçe: 300000
  - Etki: etki/etki-karar.html
  - Onay: evet
  - Kapı: `node panel/karar-ciz.test.mjs`
  - Kapı: `node panel/ciz.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 68. Panelde karar gönderimi
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `node panel/karar-ui.test.mjs`
  - Kapı: `node panel/arayuz.test.mjs etki`
  - Kapı: `bash test/hepsi.sh`
- [x] 69. Claude tarafı: kararı izle ve işle
  - Yürütücü: claude
  - Kapı: `grep -q '^## Panelden karar' CLAUDE.md`
  - Kapı: `bash test/hepsi.sh`
- [x] 70. Metrikte istek sayısı ve deney etiketi
  - Değer: 4
  - Bütçe: 300000
  - Kapı: `bash test/mdk-adim.test.sh deney temel`
  - Kapı: `bash test/hepsi.sh`
- [x] 71. Matriste token, istek ve deney satırları
  - Değer: 5
  - Bütçe: 300000
  - Kapı: `node panel/matris-token.test.mjs`
  - Kapı: `node panel/matris.test.mjs`
  - Kapı: `bash test/hepsi.sh`
- [x] 72. OpenCode v2'ye geçiş
  - Değer: 5
  - Bütçe: 400000
  - Kapı: `bash test/mdk-adim.test.sh v2 v1_token v2_kota temel kota deney`
  - Kapı: `node panel/telemetri-v2.test.mjs`
  - Kapı: `bash test/hepsi.sh`
## Karar notu: görev türüne göre model (2026-10-29)
### Faz 11 ölçümü (2026-10-29, adım 88; n küçük, gürültülü)
### Faz 11: görev türüne göre model ve paralel oturum (2026-10-29)
- [x] 81. Görev satırları ve Modeller temizliği
  - Yürütücü: claude
  - Kapı: `! grep -nE '^Modeller:.*(openrouter|-free|cursor/)' PLAN.md && grep -cE '^Görev [a-z]+: opencode-go/' PLAN.md | grep -qx 8`
- [x] 82. mdk-adim: adımın görev türüne göre model zinciri
  - Yürütücü: kodcu
  - Kapı: `bash test/mdk-adim.test.sh gorev` (Claude yazar: tür satırı seçilir; adım `Modeller:`'i öne geçer; tanımsız tür çıkış 4 + liste; tür yoksa kod; metrikte gorev)
- [x] 83. persona-tur: varsayılan model `Görev persona:`
  - Yürütücü: kodcu
  - Kapı: `bash test/persona-gorev.test.sh` (Claude yazar; persona-tur.test.sh vaka süzmediği için ayrı dosya)
- [x] 84. Model kilidi
  - Yürütücü: kodcu
  - Kapı: `bash test/mdk-adim.test.sh kilit_bekle kilit_ikinci kilit_tavan plan_dokunma` (iki koşu aynı tek modelle: ikincisi bekler; iki modelle: ikinci koşu ikinci modeli alır)
- [x] 85. Paralel koşturucu
  - Yürütücü: opencode
  - Görev: kod
  - Kapı: `bash test/mdk-paralel.test.sh`
- [x] 86. Go modeliyle inceleme
  - Yürütücü: opencode
  - Görev: kod
  - Kapı: `bash test/mdk-incele.test.sh`
- [x] 87. Kurallar ve belgeler
  - Yürütücü: claude
  - Kapı: `grep -q 'Görev persona' ~/.claude/skills/ba-pm-bakis/SKILL.md && grep -q 'mdk-paralel' CLAUDE.md && ! grep -q 'ücretsiz modelle' ~/.claude/skills/ba-pm-bakis/SKILL.md`
- [x] 88. Gerçek deneme ve ölçüm
  - Yürütücü: claude
  - Kapı: `grep -q 'Faz 11 ölçümü' PLAN.md`
- [x] 89. Model tablosu: kota deneme sayılmaz
  - Yürütücü: opencode
  - Görev: kod
  - Kapı: `node panel/kota-model.test.mjs`
- [x] 90. Adım geçmişi: kota ayrı gösterilir
  - Yürütücü: opencode
  - Görev: kod
  - Kapı: `node panel/kota-gecmis.test.mjs`
- [x] 91. Hızlı ön kontrol ve regresyon durumu
  - Yürütücü: kodcu
  - Kapı: `bash test/mdk-adim.test.sh onkontrol_durum onkontrol_kirmizi && bash test/hepsi-hizli.test.sh`
- [x] 92. Panelde ön regresyon durumu
  - Yürütücü: opencode
  - Görev: kod
  - Kapı: `node panel/regresyon.test.mjs`
## Epic 71 — gerçek performans testi yaacağız. kodu bir yerde 2. branch yapacağız. bütük bir özelliği MDK'da yapacağız, bir başka yerde tüm özellikiği tek chat'e story'siz vereceğiz.
- Durum: analiz

## Epic 74 — sistemi determinisitik bir siteme geçirmek. ve bunuda ayrıca sistemin…
- Durum: gelistirme

- [x] 320. Olay günlüğü: her değişiklik sıralı ve tekrar güvenli bir kayıt olur
  - Kabul: Verilen boş bir proje, olunca bir olay eklenir, beklenen `.mdk/olaylar.jsonl` oluşur ve olay seq 1 ile yazılır; Verilen aynı anahtarlı olay ikinci kez eklenir, olunca ekleme biter, beklenen yeni satır yazılmaz ve ilk olayın seq'i döner; Verilen beklenen seq son seq'ten farklı, olunca olay eklenmek istenir, beklenen ekleme "çakışma" hatasıyla reddedilir ve dosya değişmez; Verilen dosyanın son satırı yarım (çökme), olunca olaylar okunur, beklenen yarım satır atlanır ve bir uyarı döner; Verilen iki süreç aynı anda olay ekler, olunca ikisi de biter, beklenen seq'ler tekil ve ardışık olur; Verilen iki makinenin birleşmesinden aynı seq'li iki farklı olay ve bir yinelenen anahtar, olunca olaylar okunur, beklenen sıra (seq, ts, anahtar) ile belirlenir, yinelenen tek olur ve sonraki ekleme en büyük seq + 1 alır
  - Kabul onayı: evet
  - Ne: Yeni `mdk-olay.mjs:1-160`, `.gitattributes:1-2`.
    - `olaylariOku(kok)` → `{ olaylar, uyari }`.
    - `olayEkle(kok, { tur, varlik, veri, aktor, anahtar }, { beklenenSeq } = {})`: kilit `kilitAl(join(kok, '.mdk-log'), 'olay')` ile alınır, 50 ms aralıkla en çok 10 sn beklenir; dönüş `{ seq, yeni }`.
    - İçe aktarımda yan etki yok.
    - `.gitattributes`'a `.mdk/olaylar.jsonl merge=union` eklenir.
  - Kapı: `node test/mdk-olay.test.mjs` — geçici dizinde 6 senaryo. Eşzamanlılık için iki `node -e` alt süreci 20'şer olay ekler; seq kümesi 1..40 olmalı.

- [x] 321. Durum makinesi: Epic ve story yalnız izin verilen geçişlerle ilerler
  - Kabul: Verilen "Epic açıldı" ve "plan onaylandı" olayları, olunca durum hesaplanır, beklenen Epic "gelistirme" ve story'leri "bekliyor" görünür; Verilen story'si olmayan Epic, olunca "geliştirmeye geçti" olayı denetlenir, beklenen geçiş reddedilir ve neden söylenir; Verilen Epic'in tüm story'leri geçti, olunca durum hesaplanır, beklenen Epic "tamamlandi" ve pano maddesi "bitti" olur; Verilen bitmiş bir story için yeniden "başladı" olayı, olunca denetlenir, beklenen reddedilir; Verilen PLAN ve arşivdeki en büyük numara 306, olunca 3 numara istenir, beklenen 307, 308, 309 döner; Verilen Epic iç durumu "onay bekliyor", olunca PLAN'a yansıyacak değer istenir, beklenen bugünkü değerlerden biri (analiz, tasarim, gelistirme) döner
  - Kabul onayı: evet
  - Ne: Yeni `mdk-fsm.mjs:1-200`, saf işlevler:
    - `EPIC_GECIS`: `analiz`, `tartisma`, `tasarim`, `onay_bekliyor`, `gelistirme`, `inceleme_bekliyor`, `tamamlandi`, `arsiv`.
    - `STORY_GECIS`: `bekliyor`, `kosuyor`, `gecti`, `birlesti`, `basarisiz`, `eskale`, `yarida`, `iptal`.
    - `indirge(olaylar)` → `{ epicler, storyler, pano, sonNo, sonSeq }`.
    - `gecisDenetle(durum, olay)` → `{ ok, neden }`.
    - `numaraAyir(durum, adet)`.
    - `planDurumu(ic)`: iç durumu PLAN değerine eşler.
  - Kapı: `node test/mdk-fsm.test.mjs` — 6 senaryo, olay dizileriyle.

- [x] 322. Tek yazıcı ve göç: motor bugünkü PLAN ve panodan başlar
  - Kabul: Verilen olay günlüğü olmayan bugünkü bir proje, olunca `node mdk-motor.mjs ilklendir` çalışır, beklenen PLAN.md, arşiv ve panodaki her Epic, story ve pano maddesi "göç" olayı olur ve ikinci çalıştırma hiçbir şey eklemez; Verilen geçerli bir komut, olunca `uygula` çağrılır, beklenen olay eklenir ve yalnız değişen dosyalar tek commit'le kaydedilir, başka kirli dosyalar commit'e girmez; Verilen `mesaj` "epic 7: gelistir", olunca `uygula` commit atar, beklenen commit konusu tam olarak o olur; Verilen `sahne: true`, olunca `uygula` çağrılır, beklenen dosyalar sahnelenir ama commit atılmaz; Verilen geçersiz geçiş, olunca `uygula` çağrılır, beklenen hiçbir dosya ve olay değişmez ve çıkış 1 olur; Verilen git deposu olmayan dizin, olunca `uygula` çağrılır, beklenen olay yazılır ama commit denenmez
  - Kabul onayı: evet
  - Ne: Yeni `mdk-motor.mjs:1-190`.
    - `uygula(kok, olay, { mesaj, sahne } = {})`, sırasıyla: olayları oku → `indirge` → `gecisDenetle` → `olayEkle` → izdüşüm (323 gelene kadar no-op kancası) → `git add <yollar>` → `sahne` değilse `git commit -qm <mesaj || "motor: <tur> <varlik>"> -- <yollar>`.
    - `ilklendir(kok)`: `panel/plan.mjs` `parse` + `mdk-arsiv.mjs` `tumPlanMetni` + `yapilacaklar.json` → `aktor:'goc'` olayları, anahtar `goc:<varlik>`.
    - CLI: `node mdk-motor.mjs ilklendir|uygula <json>|durum`.
  - Kapı: `node test/mdk-motor.test.mjs` — `test/yardim.mjs` `depo()` ile 6 senaryo.
  - Bağlı: 320, 321

- [x] 323. İzdüşüm: pano, Epic durumu, story işareti ve arşiv olaylardan kendiliğinden yazılır
  - Kabul: Verilen bir Epic'in son story'si "geçti" olayı alır, olunca izdüşüm yazılır, beklenen PLAN.md'de story `[x]` olur, Epic "tamamlandı" sayılır ve panodaki maddesi "bitti" olur; Verilen Epic iç durumu "onay bekliyor", olunca izdüşüm yazılır, beklenen PLAN'daki `- Durum:` bugünkü değerlerden biri olur ve yeni değer yazılmaz; Verilen tamamlanan Epic'ler arşiv eşiğini aşar (son 2 Epic hariç), olunca izdüşüm yazılır, beklenen eski Epic'ler PLAN-gecmis.md'ye taşınır; Verilen izdüşüm ikinci kez yazılır, olunca dosyalar karşılaştırılır, beklenen hiçbir bayt değişmez; Verilen projede `yapilacaklar.json` yok, olunca izdüşüm yazılır, beklenen pano adımı sessizce atlanır
  - Kabul onayı: evet
  - Ne: Yeni `mdk-izdusum.mjs:1-170`, `mdk-arsiv.mjs:80-112`, `mdk-motor.mjs:1-190`.
    - `izdusumUygula(kok, durum)` → değişen yollar.
    - Pano `durum` yalnız `bekliyor|bitti`.
    - Epic satırı, `mdk-epic.mjs` `setField` kalıbının kopyası olmayan kendi küçük yazıcısıyla yazılır.
    - Arşiv işlevi `mdk-arsiv.mjs`'ten dışa aktarılır.
    - `mdk-motor.mjs`'teki no-op kancası `izdusumUygula`'ya bağlanır.
  - Kapı: `node test/mdk-izdusum.test.mjs` — 5 senaryo.
  - Bağlı: 322

- [x] 324. Bekçi: kayma, değişmez ihlali, sahipsiz koşu ve YZ payı tek komutta
  - Kabul: Verilen Epic bitti ama pano "bekliyor", olunca `node mdk-bekci.mjs` çalışır, beklenen fark satırı basılır ve çıkış 1 olur; Verilen aynı durum, olunca `--duzelt` ile çalışır, beklenen motor düzeltir, tek commit atılır ve tekrar koşunca çıkış 0 olur; Verilen "gelistirme" durumunda story'si olmayan Epic, olunca bekçi çalışır, beklenen değişmez ihlali adıyla söylenir; Verilen PLAN ve arşivde aynı numaralı iki story, olunca bekçi çalışır, beklenen ikisi de adıyla söylenir; Verilen `.mdk-log/wt/` altında koşan süreci olmayan bir worktree, olunca bekçi çalışır, beklenen "sahipsiz koşu" uyarısı çıkar; Verilen olaylarda aktörler kod 8, insan 1, yz 1, olunca `--json` ile çalışır, beklenen `yzPayi` 0.1 olur; Verilen commit edilmemiş PLAN.md değişikliği, olunca bekçi çalışır, beklenen bulgu olarak söylenir
  - Kabul onayı: evet
  - Ne: Yeni `mdk-bekci.mjs:1-200`, `mdk-epic.mjs:360-397`.
    - `denetle(kok)` → `{ farklar, ihlaller, sahipsiz, aktorler, yzPayi }`.
    - CLI: `--duzelt`, `--json`. Çıkış 0 temiz, 1 bulgu.
    - `mdk-epic durum`: bulgu varsa sonuna "bekçi: N bulgu (node mdk-bekci.mjs)" satırı eklenir.
  - Kapı: `node test/mdk-bekci.test.mjs` — 7 senaryo.
  - Bağlı: 323

- [x] 325. Epic komutları motordan geçer
  - Kabul: Verilen `mdk-epic ac` çalışır, olunca Epic açılır, beklenen "Epic açıldı" olayı "epic N: ac" konulu aynı commit'te olur; Verilen `tartis`, `karar`, `gelistir`, `figma` ya da `plan-onay`, olunca çalışır, beklenen her biri kendi olayını yazar, commit konusu eskisiyle aynı kalır ve PLAN.md çıktısı eskisiyle bayt bayt aynı olur; Verilen geçersiz sıra (ör. analizdeki Epic'e `gelistir`), olunca çalışır, beklenen motor reddeder ve PLAN.md değişmez; Verilen olay günlüğü yok (eski proje), olunca komut çalışır, beklenen önce `ilklendir` kendiliğinden yapılır
  - Kabul onayı: evet
  - Ne: `mdk-epic.mjs:81-87,139-359`, `mdk-fsm.mjs:28-160`, `mdk-motor.mjs:30-75`, `mdk-izdusum.mjs:44-80`.
    - `commitEt` → `uygula(kok, olay, { mesaj: 'epic N: <komut>' })`; günlük yoksa önce `ilklendir`.
    - Olay türleri: ac → `epic_acildi`, tartis → `tartisma_basladi`, karar → `karar_verildi`, gelistir → `gelistirmeye_gecildi`, plan-onay → `plan_onaylandi` (`veri.storyler`), figma → `figma_eklendi`. `mdk-fsm.mjs` bunları tanır ve geçişini denetler (karar: tartisma/analiz → tasarim; tasarim → tasarim reddedilir); `plan_onaylandi` story'leri Epic'e ekler.
    - `ilklendir` Epic durumunu (`epicDurum`) ve [x] story'leri taşır; izdüşüm `- Durum:` satırı olmayan Epic'e satır eklemez. Böylece ilk komut PLAN.md'yi bozmaz.
    - Eski `setField` yazımı gölge modda sürer; motor reddederse PLAN.md yazılmaz.
  - Kapı: `node test/epic-motor.test.mjs`
  - Bağlı: 322

- [x] 326. Numara otoritesi: çakışan story numaraları onayda kaydırılır
  - Kabul: Verilen plandaki story'ler 293-295 ama 293-297 dolu, olunca plan onaylanır, beklenen story'ler 298-300 olarak yazılır ve eski→yeni eşleme tablosu basılır; Verilen plan içinde `- Bağlı: 294` ve metinde "294'e bağlı" geçer, olunca kaydırılır, beklenen ikisi de 299 olur; Verilen numaralar çakışmıyor, olunca plan onaylanır, beklenen numaralar aynen kalır ve tablo basılmaz; Verilen kaydırılmış plan, olunca `epic/<no>/plan.md`'ye bakılır, beklenen yeni numaralı hâli kaydedilmiş olur
  - Kabul onayı: evet
  - Ne: `mdk-plan-onay.mjs:1-120`, `mdk-epic.mjs:256-321`.
    - `numaraKaydir(planMetni, enBuyuk)` → `{ metin, esleme }`, ~60 satır.
    - `plan-onay` reddetmek yerine kaydırır; en büyük numara `mdk-fsm.mjs` `numaraAyir` ile alınır.
  - Kapı: `node test/plan-numara-kaydir.test.mjs` — 4 senaryo.
    - Kaydırılan yalnız story başvuruları: `- [ ] N.`, `- Bağlı:` listesi, metindeki "N'e bağlı"; dosya satır aralıkları (`x.mjs:293-295`) ve plan dışı bağlar değişmez. Kaydırma `epic/<no>/plan.md`'ye de yazılır.
    - Planlayıcı: epic-plan-onay testindeki eski "çakışmada reddet" vakaları adım bitince kaydırmaya çevrilir.
  - Bağlı: 325

- [x] 327. Ana kopya koşturucuları story sonucunu motora yazar
  - Kabul: Verilen bir story `mdk-adim` ile ana kopyada geçer, olunca commit atılır, beklenen "story geçti" olayı ve izdüşümler aynı commit'te olur ve commit konusu yine "adım N: … (model, deneme D)" olur; Verilen deneme başarısız, olunca geri alınır, beklenen "başarısız" olayı yazılır ve geri alma bu olayı silmez; Verilen `MDK_PLAN_DOKUNMA=1` (worktree), olunca story geçer ya da başarısız olur, beklenen olay yazılmaz; Verilen story `mdk-rol kodcu` ile geçer, olunca commit atılır, beklenen olay aynı commit'te olur ve konu "adım N: … (model, rol kodcu)" kalır
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:111-120,339-360`, `mdk-rol.mjs:146-168`, `mdk-fsm.mjs:28-60,125-150`.
    - Geçen story: commit'ten önce (günlük yoksa `ilklendir`) `uygula(…, { sahne: true })` ile `story_basladi` + `story_gecti` (veri.no = N); konu değişmez.
    - Başarısız koşu (çıkış ≠ 0, geri almadan sonra): `story_basarisiz` olayı kendi commit'iyle ("adım N: başarısız (<neden>)"); ağaç temiz kalır. `mdk-fsm.mjs`: `story_basarisiz` olayı ve `basarisiz → kosuyor` geçişi.
    - `MDK_PLAN_DOKUNMA=1` → olay yok. Story numaralı bir Epic'te değilse (motor durumunda yoksa) motor atlanır, koşu eskisi gibi.
    - Eski `[x]` yazımı gölge modda sürer.
  - Kapı: `node test/kosturucu-motor.test.mjs`
  - Bağlı: 322

- [x] 328. İşçi, paralel koşu ve geri alma da motora yazar
  - Kabul: Verilen story `mdk-isci` ile worktree'de geçer, olunca ana dala alınır, beklenen "birleşti" olayı birleştirme commit'inde olur ve worktree'de olay yazılmaz; Verilen `mdk-paralel` ile iki story geçer, olunca alınırlar, beklenen her biri için olay yazılır; Verilen `mdk-geri-al` bir story'yi geri sarar, olunca bakılır, beklenen "geri alındı" olayı yazılır ve Epic yeniden "gelistirme" olur; Verilen Epic'in son story'si birleşti, olunca panoya bakılır, beklenen maddesi "bitti" olur
  - Kabul onayı: evet
  - Ne: `mdk-isci.mjs:99-140`, `mdk-paralel.mjs:78-84`, `mdk-geri-al.mjs:90-105`.
    - `uygula(…, { sahne: true })` birleştirme kilidinin içinde, kendi commit'lerinden önce çağrılır.
  - Kapı: `node test/isci-motor.test.mjs`
  - Bağlı: 322

- [x] 329. Uygulama yazıcıları motordan geçer: commit edilmemiş PLAN satırı kalmaz
  - Kabul: Verilen uygulamada Kabul onayı verilir, olunca bakılır, beklenen PLAN.md değişikliği ve olay aynı commit'te olur ve çalışma ağacı temiz kalır; Verilen görev modeli ya da profil değişir, olunca bakılır, beklenen "ayar değişti" olayıyla commit atılır; Verilen pano maddesi eklenir ya da Epic'e çevrilir, olunca bakılır, beklenen olay yazılır ve commit konusu eskisi gibi "yapılacak: …" olur; Verilen motor geçişi reddeder, olunca istek yanıtlanır, beklenen 409 döner ve dosya değişmez
  - Kabul onayı: evet
  - Ne: `panel/sunucu.mjs:461-918`.
    - El yazımları `uygula`'ya taşınır: görev modeli, profil, pano maddesi, Epic'e çevirme, Kabul onayı.
    - Panel donmuş olsa da bu bir veri kaynağı uyumudur.
  - Kapı: `node test/sunucu-motor.test.mjs`
  - Bağlı: 322

- [x] 330. Gölgeden çıkış: eski doğrudan yazmalar kalkar, bekçi ön kontrole girer
  - Kabul: Verilen koşturucu kaynakları, olunca taranır, beklenen hiçbirinde PLAN.md'ye `[x]` ya da `- Durum:` doğrudan yazımı kalmaz; Verilen olaylarla dosyalar arasında fark var, olunca `mdk-adim` başlar, beklenen ön kontrol çıkış 4 ile durur ve farkı söyler; Verilen temiz proje, olunca `mdk-adim` başlar, beklenen bekçi geçer ve koşu sürer; Verilen olay günlüğü ya da `mdk-bekci.mjs` olmayan proje, olunca `mdk-adim` başlar, beklenen bekçi atlanır
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:138-155,347`, `mdk-rol.mjs:155`, `mdk-isci.mjs:130-135`, `mdk-paralel.mjs:81-82`, `mdk-epic.mjs:300-321`.
    - Küçük silmeler ve 15 satırlık ön kontrol eklemesi.
    - Ön kontrol, `.mdk/olaylar.jsonl` ve `mdk-bekci.mjs` varsa bekçiyi regresyondan önce koşar.
  - Kapı: `node test/golge-cikis.test.mjs`
  - Bağlı: 324, 325, 327, 328, 329

- [x] 331. Tek birleştirme yolu: CLI ve Epic dağıtıcı da işçinin birleştiricisini kullanır
  - Kabul: Verilen `mdk-paralel` iki bağımsız story koşturur, olunca geçerler, beklenen ana dala `mdk-isci` ile aynı kurallarla (kilit, kirli ana kopyaya dokunmama, çıkış 10) alınırlar; Verilen `mdk-dagit birlestir`, olunca çalışır, beklenen aynı birleştirici ve kilit kullanılır; Verilen yok sayılan bağımlılık listesi, olunca kaynak taranır, beklenen tek yerde (`.mdk/bagla.json`, yoksa varsayılan) tanımlı olur
  - Kabul onayı: evet
  - Ne: `mdk-isci.mjs:12-140`, `mdk-paralel.mjs:34-99`, `mdk-dagit.mjs:137-191`.
    - `mdk-isci.mjs`: `birlestirDeneme` ve `BAGLAR` dışa aktarılır.
    - `mdk-paralel.mjs` kendi worktree/birleştirme mantığı yerine `mdk-isci.mjs`'i çağırır.
    - `mdk-dagit.mjs` `birlestirIc` ortak kilidi kullanır.
  - Kapı: `node test/tek-birlestirici.test.mjs`
  - Bağlı: 330

- [x] 332. Ana kopyada koşu yok: doğrudan çağrılan koşturucu da worktree'ye geçer
  - Kabul: Verilen ana kopyada `node mdk-adim.mjs N`, olunca çalışır, beklenen story `mdk-isci` yoluyla worktree'de koşar ve ana kopyadaki commit edilmemiş başka iş değişmez; Verilen worktree içinden çağrı (`MDK_PLAN_DOKUNMA=1`), olunca çalışır, beklenen yönlendirme olmaz; Verilen `MDK_ANA_KOPYA=1`, olunca çalışır, beklenen eski davranış sürer
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:100-125`, `mdk-rol.mjs:100-120`.
    - Giriş kontrolü ~20 satır: ana kopyada ve `MDK_PLAN_DOKUNMA` yoksa `mdk-isci.mjs <no>`'ya devreder, onun çıkış koduyla çıkar.
  - Kapı: `node test/ana-kopya-kosu-yok.test.mjs`
  - Bağlı: 331

- [x] 333. Koşu kaydı ve uzlaştırıcı: yarıda kalan koşu bulunur ve toparlanır
  - Kabul: Verilen koşan story, olunca `.mdk-log/kosu/<no>.json` okunur, beklenen aşama, pid, worktree, dal ve son nabız görünür; Verilen süreci ölmüş bir koşu kaydı, olunca uzlaştırıcı çalışır, beklenen worktree silinir, "yarıda kaldı" olayı yazılır ve story yeniden "bekliyor" olur; Verilen yaşayan koşu, olunca uzlaştırıcı çalışır, beklenen dokunulmaz; Verilen uygulama açılır, olunca koşu yöneticisi başlar, beklenen uzlaştırıcı bir kez çalışır
  - Kabul onayı: evet
  - Ne: Yeni `mdk-uzlas.mjs:1-120`, `mdk-isci.mjs:99-180`, `uygulama/kosu.mjs:82-130`.
    - `uzlastir(kok)`.
    - İşçi kayıt dosyasını açar, nabız yazar, işi bitince siler.
    - Koşu yöneticisi açılışta `uzlastir`'ı çağırır.
  - Kapı: `node test/mdk-uzlas.test.mjs`
  - Bağlı: 331

- [x] 334. Bağımsızlık hesabına kapı dosyaları da girer
  - Kabul: Verilen iki story farklı kod ama aynı test dosyasına dokunuyor, olunca başlatılabilirlik hesaplanır, beklenen yalnız küçük numaralı başlar; Verilen kapısı `node -e` olan story, olunca hesaplanır, beklenen kapı yolu eklenmez; Verilen kapı `test/hepsi.mjs` içeriyor, olunca hesaplanır, beklenen story tekil olur; Verilen `- Ne:` satırının altındaki girintili satırlarda dosya yolu var, olunca hesaplanır, beklenen o yollar da sayılır
  - Kabul onayı: evet
  - Ne: `mdk-bagimsiz.mjs:42-62`.
    - `storyDosyalari`: `- Kapı:` içindeki `node <yol>` yolları ve `- Ne:` altındaki girintili satırlardaki yollar da `dosyalar`'a eklenir.
  - Kapı: `node test/bagimsiz-kapi.test.mjs`

- [x] 335. Görev sözleşmesi: YZ çağrısı şemalı, bütçeli ve yedekli olur
  - Kabul: Verilen geçerli JSON döndüren model, olunca görev çalışır, beklenen çıktı şemadan geçer ve "yz" aktörlü bir kayıt düşer; Verilen şemaya uymayan yanıt, olunca görev çalışır, beklenen modele hata listesiyle en çok 2 onarım isteği gider; Verilen onarımdan sonra da geçersiz, olunca görev sürer, beklenen sıradaki modele geçilir; Verilen tüm modeller tükenir ya da süre dolar, olunca görev biter, beklenen `{ ok: false, neden }` döner ve hiçbir durum değişmez
  - Kabul onayı: evet
  - Ne: Yeni `mdk-gorev.mjs:1-200`.
    - `gorevCalistir({ ad, girdi, sema, modeller, onarim: 2, sure, kos })`.
    - Küçük şema doğrulayıcı: `type`, `required`, `enum`, `properties`, `items`.
    - Model çağrısı `mdk-ortak.mjs` `kos` ile yapılır, testte enjekte edilir.
    - Kayıt `.mdk-log/gorev.jsonl`'a gider.
  - Kapı: `node test/mdk-gorev.test.mjs` — sahte model ile 4 senaryo.

- [x] 336. Başarısızlık nedeni önce kuralla bulunur
  - Kabul: Verilen kapı çıktısında `ERR_MODULE_NOT_FOUND`, olunca sınıflanır, beklenen "ortam" kuralla bulunur ve model çağrılmaz; Verilen SORUN.md "test mantıksız" diyor, olunca sınıflanır, beklenen "kapı yanlış" olur; Verilen `AssertionError`, olunca sınıflanır, beklenen "model zayıf" olur; Verilen hiçbir kurala uymayan çıktı, olunca sınıflanır, beklenen karar modeli `mdk-gorev` ile çağrılır ve sonuçta kaynak "yz" yazar; Verilen sınıflama yapıldı, olunca `kararmodel.jsonl`'a bakılır, beklenen `kaynak: kural|yz` alanı vardır
  - Kabul onayı: evet
  - Ne: Yeni `mdk-sinif.mjs:1-90`, `mdk-karar.mjs:60-121`.
    - `basarisizlikSinifla({ kapiCikti, sorun, kod })` için kural tablosu.
    - `mdk-karar` önce kurala bakar, YZ'yi `gorevCalistir` ile çağırır.
  - Kapı: `node test/mdk-sinif.test.mjs`
  - Bağlı: 335

- [x] 337. Panel yorumu önce kuralla sınıflanır
  - Kabul: Verilen yorum "tamamdır geliştir", olunca sınıflanır, beklenen "onay" kuralla bulunur; Verilen "hayır böyle olmaz", olunca sınıflanır, beklenen "red" olur; Verilen soru işaretiyle biten yorum, olunca sınıflanır, beklenen "soru" olur; Verilen belirsiz uzun yorum, olunca sınıflanır, beklenen model çağrılır; Verilen uyandırıcı yorum alır, olunca istem kurulur, beklenen sınıf ve kaynağı istemde yazar
  - Kabul onayı: evet
  - Ne: `mdk-sinif.mjs:90-140`, `mdk-uyandir.mjs:62-74`.
    - `yorumSinifla` anahtar sözcük tablosu: Türkçe, `tr` küçük harf.
    - `yorumSinifi` önce kurala bakar.
  - Kapı: `node test/yorum-sinif.test.mjs`
  - Bağlı: 336

- [x] 338. Hakem yerine senaryo eşleme: kapı her senaryoyu kapsıyorsa model çağrılmaz
  - Kabul: Verilen kapı dosyası tüm `// Senaryo N` etiketlerini içeriyor ve geçti, olunca story geçer, beklenen hakem modeli çağrılmaz ve `hakem.jsonl`'a `kaynak: senaryo, hukum: gecti` yazılır; Verilen iki senaryonun etiketi yok, olunca story geçer, beklenen hakem yalnız bu iki ölçüt için çağrılır; Verilen `- İncele: evet` olan story, olunca geçer, beklenen hakem eskisi gibi tüm ölçütlerle çağrılır
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:355-375`, `mdk-hakem.mjs:60-110`.
    - Hakem bloğu önce `mdk-senaryo.mjs` `kapsamDenetle` çağırır.
    - `mdk-hakem` isteğe bağlı `--olcutler 2,4` alır.
  - Kapı: `node test/hakem-senaryo.test.mjs`
  - Bağlı: 335

- [x] 339. Plan gönderme aracı: plan motora tipli bir taslak olarak gelir
  - Kabul: Verilen Claude ya da Antigravity MCP ile `mdk_plan_gonder` çağırır, olunca plan doğrulanır, beklenen "plan gönderildi" olayı yazılır, Epic "onay bekliyor" olur ve story'ler henüz PLAN'a yazılmaz; Verilen eksik Kabul ya da Kapı, olunca gönderilir, beklenen araç hatayla döner ve eksik alanı söyler; Verilen uygulamada "Planı onayla" ya da ExitPlanMode kancası, olunca onay gelir, beklenen motor gönderilmiş planı (numara kaydırmalı) yazar ve Epic "gelistirme" olur; Verilen onaydan sonra plan değişmiş (özet farklı), olunca onay gelir, beklenen reddedilir ve yeniden gönderme istenir
  - Kabul onayı: evet
  - Ne: `mdk-mcp.mjs:16-80`, `mdk-motor.mjs:1-260`, `mdk-plan-kanca.mjs:30-70`.
    - Yeni `mdk_plan_gonder { epic, plan }` aracı.
    - Motorda `plan.gonderildi` (sha256 özeti) ve `plan.onaylandi` komutları. Doğrulama `mdk-epic.mjs` plan-onay ile ortak işlevden gelir; onu 326 dışa aktarmış olur.
    - Kanca, gönderilmiş plan varsa onu onaylar.
  - Kapı: `node test/plan-gonder.test.mjs`
  - Bağlı: 326

- [x] 340. Koruma kancası: Claude durum dosyalarına ve süreç komutlarına doğrudan dokunamaz
  - Kabul: Verilen uygulamadaki Claude oturumu PLAN.md, `yapilacaklar.json` ya da `.mdk/olaylar.jsonl`'u düzenlemek ister, olunca araç çağrılır, beklenen kanca reddeder ve "mdk_plan_gonder kullan" der; Verilen Claude `mdk-epic.mjs gelistir|karar|plan-onay` ya da `git cherry-pick|reset --hard` çalıştırmak ister, olunca çağrılır, beklenen reddedilir; Verilen Claude test dosyası yazar ya da `mdk-epic durum` çalıştırır, olunca çağrılır, beklenen izin verilir; Verilen kanca ayarı, olunca oturum açılır, beklenen PostToolUse'un yanında PreToolUse da bulunur
  - Kabul onayı: evet
  - Ne: Yeni `mdk-koruma.mjs:1-90`, `uygulama/terminal.mjs:55-65`.
    - stdin'den kanca JSON'u okunur; yasak yol ya da komut desenine uyan çağrıda çıkış 2 verilir, nedeni stderr'e yazılır.
    - `kancaAyarYaz`'a PreToolUse eklenir, eşleşme `Edit|Write|MultiEdit|Bash`.
  - Kapı: `node test/mdk-koruma.test.mjs`
  - Bağlı: 339

- [x] 341. Epic sonu kendiliğinden: inceleme, sadelik raporu, arşiv ve pano tek adımda
  - Kabul: Verilen Epic'in son story'si birleşti, olunca motor Epic sonunu işler, beklenen sadelik raporu, pano "bitti" ve arşiv tek commit'te olur; Verilen planda `Görev inceleme:` var, olunca Epic biter, beklenen `mdk-incele` son story için arka planda kendiliğinden başlar ve sonucu olay olarak yazılır; Verilen inceleme uyumu 80'in altında, olunca sonuç gelir, beklenen Epic iç durumu "inceleme bekliyor" olur ve bekçi bunu bulgu olarak gösterir
  - Kabul onayı: evet
  - Ne: `mdk-motor.mjs:190-260`, `mdk-fsm.mjs:1-200`.
    - Motora `epicSonu` dalı eklenir; `mdk-sadelik.mjs` `epicSonu` ve ayrık süreçte `mdk-incele.mjs` kullanılır.
    - `mdk-fsm.mjs`'te `inceleme_bekliyor` geçişleri olur.
  - Kapı: `node test/epic-sonu-motor.test.mjs`
  - Bağlı: 327, 328

- [x] 342. PLAN.md tamamen olaylardan üretilir
  - Kabul: Verilen göç edilmiş proje, olunca PLAN.md olaylardan yeniden üretilir, beklenen bugünkü dosyayla bayt bayt aynı olur ve Epic dışı bölümler (baş kısım, "Karar notu", "Süreç", "Sonraki iyileştirmeler") yerinde ve aynı sırada kalır; Verilen PLAN.md elle değiştirildi, olunca bekçi çalışır, beklenen fark "elle düzenleme" olarak gösterilir ve `--duzelt` olaylardaki hâle döndürür; Verilen yeni story'ler onaylandı, olunca PLAN.md üretilir, beklenen story metni olaydaki metinle aynı olur
  - Kabul onayı: evet
  - Ne: `mdk-izdusum.mjs:170-330`, `mdk-motor.mjs:1-120`.
    - `planUret(durum)`.
    - Göç olayları her bölümün ham metnini ve sırasını taşır (`ilklendir` genişler).
    - Baş kısım `ayar.degisti`, story blokları `plan.onaylandi` olayından gelir.
  - Kapı: `node test/plan-uret.test.mjs` — gerçek `PLAN.md`'nin geçici kopyasıyla gidiş-dönüş eşitliği sınanır.
  - Bağlı: 330, 339

- [x] 343. Otonom döngü: onaylanan plan kendiliğinden koşar
  - Kabul: Verilen "Otomatik koşu" açık ve bir plan onaylandı, olunca motor olayı yazar, beklenen uygulama "Koştur"a basılmadan story'leri sıraya alır; Verilen kota doldu (çıkış 6), olunca döngü sürer, beklenen yeni koşu başlamaz ve açılış saatinde kendiliğinden devam eder; Verilen story eskale oldu (çıkış 2), olunca döngü sürer, beklenen o Epic durur ve diğer Epic'ler sürer; Verilen ayar kapalı, olunca plan onaylanır, beklenen hiçbir şey kendiliğinden başlamaz
  - Kabul onayı: evet
  - Ne: `uygulama/kosu.mjs:290-379`, `uygulama/ayar.mjs:1-60`.
    - Olay günlüğü izlenir (`fs.watch`, yoksa 5 sn yoklama).
    - `plan.onaylandi` gelince ayar açıksa `kostur`, Epic'in story'leriyle çağrılır.
    - Ayar `otomatikKosu` adıyla tutulur.
  - Kapı: `node test/uygulama-otonom.test.mjs`
  - Bağlı: 333, 341

- [x] 344. Kod standardı bekçisi: kurallar kodla denetlenir
  - Kabul: Verilen bir koşu dış paket import eden dosya ekledi, olunca kapı sonrası denetim çalışır, beklenen deneme başarısız olur ve ihlal yürütücüye ipucu olarak gider; Verilen yeni döngüsel import, olunca denetlenir, beklenen döngüdeki dosyalar sırayla söylenir; Verilen bir dosya `standart.json`'daki satır tavanını ilk kez aştı, olunca denetlenir, beklenen ihlal olur, ama taban çizgisinde zaten aşkın olan dosya yalnız büyüdüyse uyarı olur; Verilen katman kuralı (ör. `panel/` → `uygulama/` yasak), olunca ihlal eden import eklenir, beklenen ihlal olur; Verilen makinede `sg` (ast-grep) kurulu ve `kurallar/*.yml` var, olunca denetlenir, beklenen bulguları da eklenir, kurulu değilse sessizce atlanır
  - Kabul onayı: evet
  - Ne: Yeni `mdk-standart.mjs:1-200`, yeni `standart.json:1-30`, `mdk-adim.mjs:320-332`.
    - Kapı sonrası regresyondan sonra koşar; ihlalde `neden='standart'` olur.
    - `mdk-bekci.mjs` de standardı çağırır.
  - Kapı: `node test/mdk-standart.test.mjs`
  - Bağlı: 330

- [x] 345. Epic ekranında deterministiklik satırı: YZ payı ve bekçi bulguları tek bakışta
  - Kabul: Verilen Epic'in olayları var, olunca Epic açılır, beklenen sağ bölmede sadelik satırının altında "kod %N · insan %M · YZ %K" satırı görünür; Verilen bekçi bulgusu var, olunca Epic açılır, beklenen satırda uyarı rozeti ve bulgu sayısı görünür; Verilen olay günlüğü yok, olunca Epic açılır, beklenen satır hiç çizilmez; Verilen açık ya da koyu tema, olunca bakılır, beklenen iki temada da okunur
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/epic.mjs:223-260`, `uygulama/ekran/stil.css`.
    - Yeni saf `deterministikSatiriHtml(ozet)`, `sadelikSatiriHtml` kalıbıyla.
    - Özet, çağıran yerde `mdk-bekci.mjs` `denetle`'den alınır.
    - `.deterministik` kuralı yalnız var olan jetonları kullanır.
  - Kapı: `node test/uygulama-deterministik-satir.test.mjs`
  - İncele: evet
  - Bağlı: 324

## Epic 75 — Ana yürütücü Antigravity olamasnda sağlayacağız
- Durum: analiz

## Epic 76 — eski paneli hatırlayalım. Ben yeni bir epic başlatıyorum. önce terminal…
- Durum: gelistirme

- [x] 349. Epic kipi düzeni: belge ana alanda, Claude terminali sağ çekmecede
  - Kabul: Verilen Epic seçili, olunca ekran çizilir, beklenen `.izgara` `epic-kip` sınıfını alır. Pano'ya ya da başka bir menü ekranına dönülünce sınıf kalkar.
  - Kabul: Verilen epic kipi, olunca çekmece başlığındaki `data-cekmece="daralt"` düğmesine basılır, beklenen `.izgara` `cekmece-kapali` sınıfını alır. İkinci basışta sınıf kalkar. Durum `localStorage` `mdk.cekmece` anahtarına try/catch ile yazılır ve açılışta okunur; `localStorage` hata atarsa ekran çökmez.
  - Kabul: Verilen epic kipi, olunca `.cekmece-tutamak` sürüklenir (pointerdown/move/up), beklenen `.izgara` üzerindeki `--cekmece` değeri 320px ile `innerWidth*0.6` arasına kırpılarak güncellenir.
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/ekran.mjs:50-56,84-90,180-251`. `epicGoster` / `panoGoster` / `ekranGoster` `epic-kip` sınıfını açıp kapatır. `epicOrtasi`'nın başına çekmece başlığı (Daralt düğmesi) ve tutamak eklenir. İş dosyası katlanırı (`.is-katla`, `#is-kutu`) olduğu gibi çekmecede kalır. `uygulama/ekran/stil.css:58-107`: `.izgara.epic-kip { grid-template-columns: 260px 1fr var(--cekmece, 440px) }`, `.epic-kip #sag { grid-column: 2; grid-row: 1 }`, `.epic-kip #orta { grid-column: 3; grid-row: 1 }`, `.cekmece-kapali { --cekmece: 40px }`, `.epic-kip .epic-sag { max-width: 920px; margin: 0 auto }`. `uygulama/ekran/terminal-ekran.mjs:28-77`: genişlik değişince xterm fit. `#orta` / `#sag` kimlikleri ile `epicSagHtml` imzası değişmez.
  - Kapı: `node test/uygulama-cekmece.test.mjs`. `test/uygulama-ekran.test.mjs` içindeki `sahte()` kalıbıyla `ekraniKur` kurulur (classList, style.setProperty ve localStorage taklitli sahte belge). Şunlar denetlenir:
    - Epic seçilince izgara `epic-kip` sınıfını alır, Pano'ya dönünce sınıf kalkar.
    - `data-cekmece` tıklamasıyla `cekmece-kapali` açılıp kapanır ve `localStorage` `mdk.cekmece` yazılır.
    - Hata atan `localStorage`'da ekran çökmez.
    - Tutamak sürüklenince `--cekmece` 320'nin altında 320'ye, `innerWidth*0.6`'nın üstünde o değere kırpılır.
  - İncele: evet

- [x] 350. Epic belgesi: eski panel sırasıyla bölümler, satır içi kroki ve senaryo, tek tartışma
  - Bağlı: 349
  - Kabul: Verilen Epic ayrıntısı, olunca `epicSagHtml` çizilir, beklenen başlığın altında bölüm atlama bağlantılarıyla `nav.belge-gosterge` ve sırasıyla şu `section[data-bolum]`'lar gelir:
    - `ozet`: iş dosyasının ilk paragrafı
    - `cozum`: plan kartları, sadelik ve deterministiklik satırı, tartışma çözüm özeti
    - `senaryo`
    - `etki`
    - `storyler`
    - `tartisma`
    - `karar`

    İçeriği olmayan bölüm çizilmez.
  - Kabul: Verilen `etki: 'etki/x.html'`, olunca belge çizilir, beklenen `etki` bölümünde `goster=once` ve `goster=sonra` iframe'leri satır içinde yer alır. Mevcut `data-etki` düğmesi "Büyüt" olarak kalır. `figma` varsa "Figma'da aç" bağlantısı görünür.
  - Kabul: Verilen `senaryo: 'Aktör: X | Adımlar: Y | Beklenen: Z'`, olunca belge çizilir, beklenen Aktör / Adımlar / Beklenen Sonuç kartı görünür. `epicVerisi` artık `senaryo` alanını taşır.
  - Kabul: Verilen 2 turlu tartışma, olunca belge çizilir, beklenen her tur başlığı belgede tam bir kez geçer. `epicKararHtml` artık turları çizmez; özet, tahmini story'ler, etki/Figma düğmeleri ve aksiyonlar kalır.
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/epic.mjs:51-126,255-298`:
    - `epicVerisi`'ne `senaryo` eklenir.
    - `epicKararHtml`'den `turHtml` çıkar.
    - `epicSagHtml` bölümlü belge olarak yeniden düzenlenir. Mevcut parçalar yeniden kullanılır: `sadelikSatiriHtml`, `deterministikSatiriHtml`, `planBolumuHtml`, `storyHtml`, `tartismaHtml`.

    `uygulama/ekran/plan-gorunum.mjs` içine `senaryoKartiHtml` gelir; `panel/ciz.mjs:678-692` `senaryoHtml` mantığından uyarlanır, panel/'den import edilmez. `uygulama/ekran/stil.css` içine şunlar girer: bölüm başlıkları, satır içi kroki (2 sütun, dar ekranda 1), yapışkan `nav.belge-gosterge`.
  - Kapı: `node test/uygulama-epic-belge.test.mjs`. Saf HTML dizesi testi. Şunlar denetlenir:
    - `data-bolum` sırası `ozet,cozum,senaryo,etki,storyler,tartisma,karar`.
    - Etki verilince satır içi `iframe` sayısı 2.
    - Senaryo kartında üç alan var.
    - Tur başlığı belgede tek kez geçiyor.
    - Etki, senaryo ve tartışma yokken o bölümler çizilmiyor.
    - `epicVerisi(...).senaryo` değeri doğru.
  - İncele: evet

- [x] 351. Gönderilen plan belgede görünür ve "Planı onayla" ile onaylanır
  - Bağlı: 350
  - Kabul: Verilen `epic/<no>/plan-gonderilen.md`, olunca `GET /api/epic?no=` çağrılır, beklenen yanıtta `planYapisi` ile kurulmuş `gonderilen: { yapi }` gelir. Dosya yoksa alan `null` olur.
  - Kabul: Verilen `gonderilen.yapi` var ve onaylı plan yok, olunca Epic belgesi çizilir, beklenen `cozum` bölümünde "Gönderilen plan" kartları ve `data-plan-onay` düğmesi görünür. Onaylı plan varsa gönderilen plan çizilmez.
  - Kabul: Verilen `POST /api/plan-onay {epic}`, olunca istek işlenir, beklenen sunucu `node mdk-epic.mjs plan-onay <no>` çalıştırır. Çıkış 0 ise `{tamam:true}`, değilse `{tamam:false, hata:<stderr ilk satırı>}` döner. Düğme yükleniyor durumuna geçer, sonuç `sagBildirim` ile gösterilir. SSE izleyicisi `plan-gonderilen.md` değişikliğini de yayar.
  - Kabul onayı: evet
  - Ne:
    - `panel/sunucu.mjs:146-153,1297-1362`: izleyiciye `plan-gonderilen.md` eklenir. `/api/epic`'e `gonderilen` alanı eklenir. Yeni `POST /api/plan-onay`, var olan karar uç noktasının alt süreç kalıbıyla yazılır.
    - `uygulama/ekran/epic.mjs:257-264`: `planBolumuHtml` gönderilen planı ve onay düğmesini çizer.
    - `uygulama/ekran/ekran.mjs:360-400`: `data-plan-onay` tıklaması `api('/api/plan-onay', {epic})` çağırır.
  - Kapı: `node test/uygulama-plan-gonderilen.test.mjs`. Geçici bir git deposunda `panel/sunucu.mjs` `baslat` kurulur. Şunlar denetlenir:
    - `epic/<no>/plan-gonderilen.md` yazılınca `/api/epic` yanıtında `gonderilen.yapi.storyler.length > 0` olur.
    - `planBolumuHtml({gonderilen})` çıktısında `data-plan-onay` bulunur; onaylı plan da verilirse bulunmaz.
    - Geçici depoda gönderilmiş geçerli bir planla `/api/plan-onay` çağrılınca `tamam:true` döner ve `epic/<no>/plan.md` oluşur. Bozuk planda `tamam:false` döner.

## Epic 77 — Epic 76 düzeltmeleri: çekmece, belge ve süreç açıkları
- Durum: tasarim

## Sonraki iyileştirmeler
- **Kullanıcı kararları (2026-12-03), strateji sırası onaylı (`strateji/katman-raporu.md`):** Epic 56 bağlam diyeti → senaryo kapısı → maliyet politikası → Orca adaptörü → ACP + "Claude çıktı" → panel küçültme. **Panel donduruldu:** küçültme Epic'ine kadar panele yeni özellik eklenmez, yalnız hata düzeltme ve veri kaynağı uyumu yapılır. **Ücretsiz modeller bu kurulumun ana akışından çıkacak** (maliyet politikası Epic'inde; o zamana kadar story'ler `mdk-rol kodcu` ile koşar); ücretsiz modeller Orca üzerinden kullanılacak. Katman kontrolü kural değil kod: `mdk-epic gelistir` iş dosyasında dolu `## Hazır çözüm` ister (story 229). Bitmiş Epic'ler `PLAN-gecmis.md`'de (`node mdk-arsiv.mjs`); eski `PLAN-ARSIV.md` ayrı, eski bir anlık kopya.
- **Yapılacaklar Epic'lere çevrildi (kullanıcı kararı, 2026-11-15).** Sıra mantığı: önce koşturucunun güvenilirliği (boşa giden deneme), sonra kullanıcının gördüğü güven ekranları, sonra iş girişi, en sonda büyük mimari işler ve kurulum. Eski madde numaraları parantezde.
  - Epic 28 Sağlayıcı hataları (8+9) → Epic 29 Koşturucu denetimleri (6+12) → Epic 30 Kapıyı sade dille göster (1) → Epic 31 Maliyet ve deneme göstergesi (3) → Epic 32 Rol → model profilleri (10) → Epic 33 Yapılacaklar listesi ve panelden iş girişi (4+5) → Epic 34 Bağlam bütçesi (13) → Epic 35 Persona bağımsız ilk görüş (14) → Epic 36 Yalıtılmış test ve geri alma (15) → Epic 37 Terminalsiz kurulum (2+11; Windows denemesi 7 bu Epic'in elle adımı).
  - Park: depo haritası (16). Tree-sitter gerektirir, "bağımlılık yok" kuralına ters; Epic 34 (bağlam bütçesi) sonuçlarına göre yeniden bakılır.
  - Lisans: agent-kanban ve `dyad/src/pro` FSL; bunlardan yalnız fikir alınır, kod alınmaz.
  - 2026-11-14 listesinden tamamlananlar (kayıt için): personaların yeniden tasarımı (Epic 22-23), bash koşturucuların ve testlerin Node'a taşınması (Epic 25-26).
  - Bilinen kusur (Epic 27): Araştırma sekmesine geçince "Eski araştırma notu" kendiliğinden açılıyor; tarayıcı `#arastirma` adres parçasının hedefi `<details>` içinde olduğu için onu açıyor. Çözüm: içteki `section` kimliğini değiştirmek (`panel/arastirma.test.mjs:70` ve `panel/sekme.test.mjs:55` de güncellenir).
  - Teknik inceleme yapıldı (2026-11-15, Copilot CLI kuruldu): altı depo `strateji/teknik/` altında, sıralı fikir listesi `strateji/teknik/ozet.md`. İlk iki fikir Epic 28 oldu.
- Kapıları (testleri) belirleme biçimini iyileştir: şu an adım başına dar, tek komut. Hedef: yapılan geliştirmeyi kapsayan (başarı/hata/sınır durumu, kullanıcı senaryosu) net kapılar.
- Personalar (2026-10-27, adım 31-39 ve 58): `personalar.md` v2 üç alan, `persona-tur.sh` ile OpenCode'da ücretsiz modelle çalışıyor. Üç alan da gerçek kararla denendi (adım 36-38, 60-61); sessiz model 60 sn sonra atlanır (adım 59, `PERSONA_ILK`).
- Gözlem: adım 7 yaklaşık 730 bin token harcadı (diğerleri 40-140 bin); adım başına token bütçesi ve dar adım kuralı düşünülebilir.
