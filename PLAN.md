# MDK (MM Development Kit)

Amaç: Claude planlar, OpenCode (Go aboneliği modelleriyle) geliştirir; kalite kapıdan geçerek garanti edilir.
Bu plan bu aracın kendi canlı kontrol panelini ve etki görünümünü yapar.

Yürütücü: opencode
Modeller: opencode/deepseek-v4.1-flash-free, opencode/mimo-v2.6-flash-free
Görev kod: opencode-go/deepseek-v4.1-flash, opencode/mimo-v2.6-flash-free
Görev tasarim: opencode/deepseek-v4.1-flash-free, opencode-go/deepseek-v4.1-flash
Görev persona: agy/gemini-4-carbon-medium, agy/gemini-4-hydrogen-medium
Görev kapi: opencode-go/deepseek-v4.1-flash
Görev inceleme: opencode-go/deepseek-v4.1-flash
Görev eskale: opencode-go/deepseek-v4.1-flash
Görev mekanik: opencode-go/deepseek-v4.1-flash
Görev arastirma: opencode-go/deepseek-v4.1-flash
Görev hakem: opencode-go/deepseek-v4.1-flash
Görev karar: opencode-go/deepseek-v4.1-flash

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

## Epic 75 — Ana yürütücü Antigravity olamasnda sağlayacağız
- Durum: analiz

## Epic 80 — Persona tartışmasını uygulamada deneyimlemek
- Durum: gelistirme

- [x] 367. epic-tartis: ağırlıklı ve kısa tartışma
  - Kabul: Verilen üç persona ve `--agirlik "A=2,B=1,C=0"`, olunca epic-tartis koşar, beklenen C hiç çağrılmaz ve tartisma.json personalar alanı A için carpan 2 yuzde 67, B için carpan 1 yuzde 33 içerir; Verilen ağırlık bayrağı yok, olunca epic-tartis koşar, beklenen tüm personalar carpan 1 ve yuzde değerlerinin toplamı tam 100 olur; Verilen `--odak A`, olunca epic-tartis koşar, beklenen A carpan 3, diğerleri carpan 1 ve odak.carpan 3 alanı korunur; Verilen ağırlıklı koşu, olunca tur 3 istemi kurulur, beklenen istem her persona için "%NN (×N)" satırı, "## Sentez", "## Kritik cümleler", "## Tahmini story listesi" başlıkları ve emniyet kuralını içerir, "## UI/UX etkisi" içermez; Verilen herhangi bir koşu, olunca tur 1 ve tur 2 istemleri kurulur, beklenen ikisinde de "En çok 60 kelime" geçer ve tur 1 isteminde yüzde ya da çarpan geçmez; Verilen ×0 dışında tek persona bırakan `--agirlik`, olunca epic-tartis koşar, beklenen çıkış 2 ve "en az 2 persona" iletisi.
  - Kabul onayı: evet
  - Ne: `epic-tartis.mjs:12-20` (`--agirlik "Ad=N,…"` ayrıştırma; `--persona` ve `--odak` geriye uyumlu kalır ve ağırlığa çevrilir: `--odak` = o persona ×3, diğerleri ×1; `--persona` = listede olmayanlar ×0). `epic-tartis.mjs:85-130`: ×0 olanlar elenir, yüzde en büyük kalan yöntemiyle toplam 100'e yuvarlanır, `personalar: [{ad, carpan, yuzde}]` json'a yazılır. `epic-tartis.mjs:133-150`: tur 1 ve tur 2'de 120 → 60 kelime. Tur 1'e ağırlık girmez; "Bağımsız ilk görüş" ve "katıldığın" ibareleri korunur. `epic-tartis.mjs:155-180`: tur 3 başlıkları `## Sentez` (≤5 madde), `## Kritik cümleler` (her persona için `Ad: "alıntı"`, sonucu etkileyen tek cümle), `## Tahmini story listesi`, `## Açık sorular` (en çok 2). Moderatöre yüzde tablosu verilir: "çatışmada yüksek ağırlık kazanır; emniyet riskleri (kırmızı kapı, kota, bloklayıcı teknik risk) hiçbir ağırlıkla bastırılamaz". "Görüş ayrılıklarını" ibaresi ve virgülle birleşik persona adları korunur.
  - Kapı: `node test/tartis-agirlik.test.mjs`

- [ ] 368. mdk-epic: yeniden tartışma ve plan-gonder onay bekçisi
  - Kabul: Verilen tartışması bitmiş ve onaysız Epic, olunca `mdk-epic tartis <no>` yeniden koşar, beklenen önceki dosya epic/<no>/tartisma-1.json olarak saklanır, yeni tartisma.json yazılır ve çıkış 0; Verilen tartisma.json durumu suruyor, olunca `mdk-epic tartis <no>` çağrılır, beklenen çıkış 1 ve "tartışma sürüyor" iletisi; Verilen Tartışma alanı olan ve Onay alanı evet olmayan Epic, olunca `mdk-epic plan-gonder <no> <dosya>`, beklenen çıkış 1 ve "tartışma sonucu onaylanmadı" iletisi; Verilen tartisma.json durumu suruyor olan ve Tartışma alanı olmayan Epic, olunca plan-gonder, beklenen çıkış 1; Verilen Tartışma alanı ve Onay evet olan Epic, olunca geçerli planla plan-gonder, beklenen çıkış 0.
  - Kabul onayı: evet
  - Ne: `mdk-epic.mjs:224-253` (tartis). Durum `suruyor` ise reddeder. Var olan tartisma.json'u ilk boş `tartisma-N.json` adına taşır, sonra koşturur. `mdk-epic.mjs:301-320` (plan-gonder): `kat.tartisma && !kat.onay` ya da `tartismaDurum(no) === 'suruyor'` ise hata. `mdk-fsm.mjs:62-63`: `EPIC_IZIN.tartisma`'ya `'tartisma'` eklenir (yeniden tartışma). Testte tartışma betiği `MDK_EPIC_TARTIS` ile sahte verilir.
  - Kapı: `node test/epic-yeniden-tartis.test.mjs`

- [ ] 369. panel sunucusu: tartışma başlatma, canlı okuma, onay → karar
  - Kabul: Verilen analizdeki Epic ve gövde `{epic, agirlik:{A:2,B:1,C:0}}`, olunca POST /api/epic-tartis, beklenen 202 yanıtı ve mdk-epic betiği arka planda `tartis <no> --agirlik "A=2,B=1,C=0"` argümanlarıyla başlar; Verilen ×0 dışında tek persona, olunca POST /api/epic-tartis, beklenen 400; Verilen epic/<no>/tartisma.json durumu suruyor, olunca POST /api/epic-tartis, beklenen 409; Verilen PLAN'da Tartışma alanı olmayan ama epic/<no>/tartisma.json dosyası olan Epic, olunca GET /api/epic?no=<no>, beklenen yanıtın tartisma alanı dosyanın içeriğidir; Verilen tartisma.json durumu bitti ve Onay alanı olmayan Epic, olunca POST /api/karar `{epic, tur:'onay'}`, beklenen karar kaydı yazılır ve mdk-epic betiği `karar <no> onay` ile çağrılır; Verilen tartışması olmayan Epic, olunca POST /api/karar onay, beklenen mdk-epic betiği çağrılmaz; Verilen `karar` alt süreci çıkış 1 verir, olunca POST /api/karar onay, beklenen yanıt `{tamam:false, hata}` içerir.
  - Kabul onayı: evet
  - Ne: `panel/sunucu.mjs:1236-1300`: `altSurec` ve `planOnayAl` yanına `epicTartisAl` eklenir. `yazmaIzni` ve JSON denetimi aynı kalıpla yapılır. `spawn` beklenmeden (`detached` değil, sunucu çocuğu) koşar. Epic başına tek koşu `Map` ile tutulur. Betik `MDK_EPIC_BETIK` ile değiştirilebilir. `panel/sunucu.mjs:1345-1365`: yönlendirme. `panel/sunucu.mjs:1575-1615` (/api/epic): `- Tartışma:` yoksa `epic/<no>/tartisma.json` okunur, aynı yol güvenliğiyle. `panel/sunucu.mjs:270-310` (/api/karar): `tur==='onay'` ve tartışma bitti ve onaysız ise `altSurec(betik, ['karar', no, 'onay'], 60000)`; başarısızsa hata döner. Kişiler `/api/durum` `personaTakim`'den gelir; yeni uç gerekmez.
  - Kapı: `node test/sunucu-epic-tartis.test.mjs`

- [ ] 370. Epic belgesi: kapalı turlar ve sade sentez
  - Kabul: Verilen üç turlu bitmiş tartışma, olunca tartismaHtml çizer, beklenen her tur open özniteliği olmayan bir wa-details içinde, özetinde tur adı ve mesaj sayısı vardır ve persona-balon sınıfı korunur; Verilen "## Sentez" altında 3 madde, "## Kritik cümleler" altında 2 alıntı ve "## Tahmini story listesi" altında 2 madde olan çözüm, olunca epicKararHtml çizer, beklenen sentez maddeleri ayrı listede, kritik cümleler persona adıyla .kritik-cumle öğelerinde ve yalnız 2 madde "Tahmini story listesi" altındadır; Verilen eski biçimli çözüm ("## Çözüm" ve "## Tahmini story listesi"), olunca epicKararHtml çizer, beklenen özet ve story listesi bugünkü gibi çıkar; Verilen durumu suruyor ve 2 turu olan tartışma, olunca tartismaHtml çizer, beklenen .tartisma-suruyor göstergesi "Tur 2 sürüyor" metnini içerir ve özet bölümüne persona mesajları dökülmez; Verilen durumu yetersiz tartışma, olunca tartismaHtml çizer, beklenen "Tartışma tamamlanamadı" uyarısı; Verilen personalar alanında carpan ve yuzde olan tartışma, olunca tartismaHtml çizer, beklenen her persona için "×N · %NN" ağırlık şeridi.
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/plan-gorunum.mjs:86-105` (`tartismaHtml`): tur başına `<wa-details summary="Tur adı · N mesaj">`; sürüyor ve yetersiz göstergesi; ağırlık şeridi. `uygulama/ekran/epic.mjs:104-140` (`cozumAyristir`): `Sentez`, `Kritik cümleler` ve `story` başlıkları ayrı ayrıştırılır. Turlardan özet üretme geri dönüşü yalnız `durum==='bitti'` iken çalışır. `uygulama/ekran/epic.mjs:134-185`: `tartismaOzetHtml` ve `epicKararHtml` sentezi ve kritik cümleleri çizer. Sınıflar korunur: `tartisma-ozet`, `Tartışma özeti`, `Tahmini story listesi`, `epic-onay`.
  - Kapı: `node test/tartisma-gorunum.test.mjs`

- [ ] 371. Epic ekranı: ağırlık formu, başlatma ve canlı izleme
  - Kabul: Verilen dört persona ve tartışması olmayan analizdeki Epic, olunca tartisFormHtml çizer, beklenen her persona için ×1, %25, − ve + düğmeleri ve "Personalarla tartıştır" düğmesi; Verilen hepsi ×1 ağırlık, olunca carpanDegis A için +1, beklenen A ×2 ve yüzdeler 40/20/20/20; Verilen A ×2, olunca tartisFormHtml çizer, beklenen A adının yazı boyu ×1 olanlardan 2pt büyüktür; Verilen A ×3, olunca carpanDegis +1, beklenen A ×3 kalır, Verilen A ×0, olunca carpanDegis −1, beklenen A ×0 kalır; Verilen ×0 dışında tek persona, olunca tartisFormHtml çizer, beklenen başlat düğmesi disabled ve "en az 2 persona" ipucu; Verilen tartisma durumu suruyor, olunca izlemeGerekli çağrılır, beklenen true, Verilen durum bitti ya da null, olunca izlemeGerekli, beklenen false; Verilen bitmiş ve onaysız tartışma, olunca tartisFormHtml önceki personalarla çizer, beklenen düğme metni "Yeniden tartıştır" ve çarpanlar önceki koşudakidir.
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/tartis-form.mjs` (yeni, saf işlevler): `yuzdeler(agirlik)` (en büyük kalan yöntemi, toplam 100), `carpanDegis(agirlik, ad, ±1)` (0–3 arası sınırlı), `tartisFormHtml(personalar, agirlik, {yeniden})`, `izlemeGerekli(tartisma)`. Yazı boyu `11pt + 2pt × (çarpan − 1)`; ×0 soluk ve üstü çizili. `uygulama/ekran/ekran.mjs:280-300`: analiz ya da tasarım aşamasında, onaysız Epic'in karar kutusunun üstüne form. Kişiler `/api/durum` `personaTakim`'den gelir. `uygulama/ekran/ekran.mjs:520-545`: −/+ ve başlat tıklamaları → `POST /api/epic-tartis`. `izlemeGerekli` true iken 3 sn'lik `setTimeout` döngüsü yalnız Epic belgesini yeniler, ekran değişince durur. `uygulama/ekran/stil.css:160-180`: form, çarpan rozeti ve sürüyor göstergesi.
  - Bağlı: 369, 370
  - İncele: evet
  - Kapı: `node test/tartis-form.test.mjs`

## Epic 81 — panodaki dosya ekle butonua basınca eğer WSL'de isem ana makinede windows'u…
- Durum: analiz

## Epic 82 — epic'in üst kısmında gözüken tamamlandı gibi statülerde bir sıkıntı var. iş…
- Durum: analiz

## Epic 83 — uygulama sol menüyü dğeiştireceğiz. Bunun için önerilere ihtiyacım var.…
- Durum: analiz

## Epic 84 — Story koşu bilgileri Epic ekranında
- Durum: analiz

## Epic 85 — Ayarlar menüsü ve otomatik koşu ayarı
- Durum: analiz

## Epic 86 — Makineler arası taşıma: git dışı Epic ve ölçüm dosyaları
- Durum: analiz

## Epic 87 — bir epic açıldı, ancak işlem yapılmadı sonradan girdim. termianl kapalı…
- Durum: gelistirme

- [ ] 380. Oturum istemi ve kipi Epic aşamasına göre seçilir
  - Kabul: Verilen story'siz ve taslaksız Analiz Epic'i, olunca `oturumIstemi(no, ayrinti, plan)` çağrılır, beklenen `kip` 'plan' ve istem bugünkü `ilkIstem` metnidir; Verilen taslağı gönderilmiş ama onaylanmamış Epic, olunca `oturumIstemi` çağrılır, beklenen `kip` 'plan' ve istem "onay bekliyor" ile "yeniden plan yazma" ifadelerini içerir; Verilen story'leri olan Geliştirme Epic'i, olunca `oturumIstemi` çağrılır, beklenen `kip` 'varsayilan', istem story numaralarını içerir ve planlayıcı istemi içermez ("story taslağını sun" yok); Verilen `terminalYoneticisi` sahte pty ile, olunca `ac({ devam: true, istem, kip: 'varsayilan' })` kayıtlı oturumla çağrılır, beklenen spawn argümanları `--resume <kimlik>` ve istemi içerir, `--permission-mode plan` içermez
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/ekran.mjs:55-58`: `ilkIstem` kalır (Analiz istemi). Yanına dışa açık, saf bir `oturumIstemi(no, ayrinti, plan)` eklenir ve `{ istem, kip }` döner:
      - Bitmemiş story yoksa ve hepsi bittiyse: Tamamlandı istemi ("Epic tamamlandı; yalnız sorulanı yanıtla, plan ya da story yazma"), `kip: 'varsayilan'`.
      - Story varsa: Geliştirme istemi (story no'ları ve bitti/bekliyor durumu; "story'ler yazılı, yeniden plan ya da story yazma; `node mdk-epic.mjs durum` ile durumu özetle ve kullanıcıyı bekle"), `kip: 'varsayilan'`.
      - `plan?.taslak` var ve `plan?.onayli` yoksa: "plan gönderildi, onay bekliyor; yeniden plan yazma, kullanıcının geri bildirimini bekle", `kip: 'plan'`.
      - Hiçbiri değilse: `ilkIstem`, `kip: 'plan'`.
    - `uygulama/ekran/ekran.mjs:365-410` `oturumBaslat`: zaten çekilen `detay` (`/api/epic`) ve `ayrinti` ile `oturumIstemi` çağrılır. `istem` ve `kip` `devam` olsa da olmasa da `mdk.terminal.ac`'a geçer. Bekleyen kararların eklenmesi bugünkü gibi kalır.
    - `uygulama/terminal.mjs:89-125` `ac`: `kip` parametresi alır (varsayılan 'plan'). Yeni oturumda `kip === 'plan'` değilse `--permission-mode plan` eklenmez. Devamda `['--resume', kimlik, '--settings', ayar]`'ın sonuna `istem` verilmişse o eklenir. `ana.mjs`'teki `terminal:ac` işleyicisi `kip`'i geçirir (`uygulama/ana.mjs:110-111`).
  - Kapı: `node test/oturum-istem.test.mjs`. Kabul senaryolarının hepsi denetlenir. `ekran.mjs`'ten `oturumIstemi` içe aktarılır. `terminalYoneticisi` sahte pty ve sahte claude yoluyla kurulur. Spawn argümanları kaydedilip doğrulanır.

- [ ] 379. Oturum düğmesi aşamayı söyler ve ne yapacağını açıklar
  - Kabul: Verilen oturumu ve story'si olmayan Analiz Epic'i, olunca `epicSagHtml` çizilir, beklenen düğme metni "Planla", `data-oturum-ac` özniteliği ve "Claude bu Epic'i plan kipinde planlar" açıklamasıdır; Verilen oturumu olan Analiz Epic'i, olunca `epicSagHtml` çizilir, beklenen düğme "Planlamaya devam et", `data-oturum-devam` ve önceki konuşmanın süreceğini söyleyen açıklamadır; Verilen story'leri olan Epic (oturum olsun ya da olmasın), olunca `epicSagHtml` çizilir, beklenen düğme "Claude'a sor" ve açıklama "Story'ler yazılı, Claude yeniden plan yazmaz, durumu özetler" olur, oturum varsa `data-oturum-devam`, yoksa `data-oturum-ac` taşır
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/epic.mjs:368-406` `epicSagHtml` içinde `oturumDugme` (bugün 382-384) saf bir `oturumDugmesiHtml(ayrinti, oturum, plan)` yardımcısına taşınır. Bu yardımcı dışa açıktır. Aşamaya göre düğme metnini, aynı `data-oturum-ac` / `data-oturum-devam` özniteliğini ve altında `<p class="oturum-aciklama">` tek satırlık açıklamayı üretir. Taslak onay bekliyorsa metin "Planı gözden geçir", açıklama "Plan onay bekliyor, Claude yeniden plan yazmaz" olur. `ekran.mjs` tıklama işleyicisi değişmez.
  - Kapı: `node test/oturum-dugme.test.mjs`. Kabul senaryolarının hepsi denetlenir. `epicSagHtml` ve `oturumDugmesiHtml` çıktısı metin ve öznitelik üzerinden doğrulanır.

## Epic 88 — epic'i koştur dedim mac'te böyle bir sürü aynı şeyi açmaya çalıştı sonra…
- Durum: analiz

## Epic 90 — Son başarısız denemeden sonra ağaç temiz
- Durum: tasarim

## Epic 92 — panodan yeni bir iş girdiğimde eğer, bu yapılacaklar listesindeki bir epic ile…
- Durum: analiz

## Epic 97 — bilgisayar takılıyordu. claude'ye araştırtım bir rapor yazdı. buna göre bir…
- Durum: analiz

## Epic 98 — Onay kancası ExitPlanMode planı yerine bekleyen gönderilmiş planı yazıyor
- Durum: gelistirme

- [ ] 381. Onay kancası gönderilmiş planla ExitPlanMode planı farklıysa reddeder ve kaynağı söyler
  - Kabul: Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode story'leri farklı plan B ile onaylanır, beklenen çıkış 2, PLAN.md değişmez, iletide "farklı", "mdk_plan_gonder" ve "Planı onayla" geçer; Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode aynı story'li (açıklaması farklı) planla onaylanır, beklenen çıkış 0, A yazılır ve iletide "gönderilmiş plan" geçer; Verilen bekleyen gönderim yok, olunca ExitPlanMode plan B ile onaylanır, beklenen çıkış 0, B yazılır ve iletide "ExitPlanMode planı" geçer; Verilen bekleyen gönderilmiş plan A, olunca ExitPlanMode planı boş ya da story'siz gelir, beklenen çıkış 0 ve A yazılır
  - Kabul onayı: evet
  - Ne: `mdk-plan-kanca.mjs:49-104`. Taslak kipi (satır 53-63) değişmez. Kalıcı kipte satır 50'deki "plan yok → çıkış 2" kontrolü gönderim kontrolünün arkasına taşınır: gönderim bekliyorsa boş plan da kabul edilir. Gönderim bekliyorsa `epic/<no>/plan-gonderilen.md` okunur ve iki planın story blokları `planStoryleri()` (`mdk-plan-onay.mjs`) ile karşılaştırılır: her `blok` için `replace(/\s+/g,' ').trim()`, sonra sırayla eşitlik. Dosya okunamazsa karşılaştırma atlanır ve bugünkü dosyasız `plan-onay` hatayı kendisi bildirir. ExitPlanMode planında story varsa ve bloklar farklıysa `mdk-epic.mjs` çağrılmadan `bitir(2, …)` ile çıkılır. İleti "farklı" der, iki planın story numaralarını verir ve iki yol sunar: ExitPlanMode planını mdk_plan_gonder ile (ya da `node mdk-epic.mjs plan-gonder <no> epic/<no>/plan-taslak.md`) yeniden gönder, ya da gönderilmiş planı uygulamada "Planı onayla" ile onayla. Bloklar aynıysa ya da ExitPlanMode planı boşsa ya da story'sizse bugünkü dosyasız `plan-onay` çağrısı yapılır. Başarı iletisi kaynağı söyler: `Plan onaylandı (gönderilmiş plan): …` ya da `Plan onaylandı (ExitPlanMode planı): …`; "1 story" ve "yeniden yazma" ifadeleri kalır. Satır 65'teki yorum güncellenir. Mevcut `test/plan-gonder` ve `test/uygulama-plan-kanca` testleri değişmeden yeşil kalmalı. Kapı için kalıp: `test/uygulama-plan-kanca` testindeki `depo`/`commit`/`oku`/kanca girdisi; gönderim için geçici depoda `node <KOK>/mdk-epic.mjs plan-gonder 8 <dosya>` doğrudan koşulur (MCP gerekmez, `test/plan-gonder` testindeki `kur()` gibi yalın depo yeter).
  - Kapı: `node test/plan-kanca-fark.test.mjs` (Kabul senaryolarının hepsi denetlenir)

## Epic 99 — Kapı kuralı koşturucuda ve plan görünümünde de ortak olsun
- Durum: gelistirme

- [ ] 382. Koşturucu ve plan görünümü Kapı'yı ortak kuralla okur
  - Kabul: Verilen Kapı satırı tırnaksız story'li plan metni, olunca planYapisi çağrılır, beklenen uyarilar "story 20: Kapı komutu ters tırnak içinde olmalı" içerir; Verilen Kapı'sı ters tırnaklı story'li plan metni, olunca planYapisi çağrılır, beklenen uyarilar boş; Verilen Kapı satırı tırnaksız story'li PLAN.md, olunca mdk-adim.mjs koşulur, beklenen çıkış 4 ve "Kapı yok", mdk-adim.mjs kapiKomutlari'yı mdk-plan-onay.mjs'ten içe aktarır ve satır içi Kapı regex'i kalmaz
  - Kabul onayı: evet
  - Ne: `panel/plan-yapi.mjs:1-55`: `kapiKomutlari` içe aktarılır; `planYapisi` her story için Kapı satırı var ama `kapiKomutlari(blok)` boşsa `story N: Kapı komutu ters tırnak içinde olmalı` uyarısı ekler (Kapı eksik uyarısı aynen kalır). `mdk-adim.mjs:1-20,97`: `import { kapiKomutlari } from './mdk-plan-onay.mjs'`; `const KAPILAR = kapiKomutlari(blok)` ("Kapı yok" / çıkış 4 davranışı aynı).
  - Kapı: `node test/kapi-ortak.test.mjs`

## Epic 100 — Kapı kuralı koşturucuda ve plan görünümünde ortak
- Durum: gelistirme

- [x] 383. Kapı kuralı mdk-adim ve plan görünümünde kapiKomutlari ile ortak
  - Kabul: Verilen Kapı satırı ters tırnaksız story içeren plan metni, olunca planYapisi çağrılır, beklenen uyarilar "story N: Kapı komutu ters tırnak içinde olmalı" içerir ve o story için "Kapı eksik" içermez; Verilen biri Kapı satırı olmayan biri ters tırnaklı Kapı'lı iki story, olunca planYapisi çağrılır, beklenen yalnız ilk story için "story N: Kapı eksik", ikincisi için uyarı yok; Verilen geçici depoda tırnaksız Kapı'lı açık story, olunca MDK_ANA_KOPYA=1 ile mdk-adim.mjs N koşulur, beklenen çıkış 4, çıktıda "adım N: Kapı komutu ters tırnak içinde olmalı" ve .mdk-log/donmus/mdk-plan-onay.mjs var
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:22-24` MODULLER listesine `mdk-plan-onay.mjs` eklenir (donmuş kopya modülü bulsun); `mdk-adim.mjs:36-38` yanına `const { kapiKomutlari } = await import('./mdk-plan-onay.mjs');`; `mdk-adim.mjs:97-98` satır içi regex yerine `const KAPILAR = kapiKomutlari(blok);`, boşsa: blokta `/^\s*- Kapı:/m` satırı varsa `adım ${N}: Kapı komutu ters tırnak içinde olmalı`, yoksa `adım ${N} için Kapı yok`; ikisi de çıkış 4. `panel/plan-yapi.mjs:3` importa `kapiKomutlari` eklenir; `panel/plan-yapi.mjs:46-53` `planYapisi` uyarı döngüsü `planStoryleri` sonucunun `blok`'unu kullanır: Kapı satırı yoksa `story N: Kapı eksik`, varsa ve `kapiKomutlari(blok)` boşsa `story N: Kapı komutu ters tırnak içinde olmalı` (mdk-epic.mjs:343 ile aynı ileti). Dönen yapının diğer alanları değişmez.
  - Kapı: `node test/kapi-ortak.test.mjs`

## Epic 101 — Alt yürütücü kapı verimi ve maliyet ölçümü
- Durum: gelistirme

- [x] 384. Senaryo kontrolü doğru yazılmış mesajları görür ve ret ipucu sorunu aynen söyler
  - Kabul: Verilen etiketli ve beklenen değeri metin olan `assert.equal(kip, 'plan', 'Senaryo 1: …')` ile önceki argümanında metin bulunan `assert.ok(existsSync(join(R, 'a.json')), 'Senaryo 1: …')` vakaları, olunca `siraDenetle` çağrılır, beklenen null döner; Verilen dosya başında `// Senaryo 1..3` açıklama listesi ve ardından sıralı etiketli vakalar, olunca `siraDenetle` çağrılır, beklenen null döner; Verilen etiketleri 1, 3, 2 sırasıyla ilk kez görünen ya da Senaryo 2 için hiçbir `'Senaryo 2:` metni olmayan kapı, olunca `siraDenetle` çağrılır, beklenen sorun metni ilgili numarayı söyler; Verilen `kapi_senaryo` ile reddedilen sırasız kapı, olunca sonraki deneme istemi üretilir, beklenen istem `siraDenetle`'nin sorun metnini aynen içerir
  - Kabul onayı: evet
  - Ne: `mdk-senaryo.mjs:66-91`: `mesajDizeleri` kaldırılır. `siraDenetle` iki kuralı şöyle uygular. Sıra: `// Senaryo N` etiketlerinden her numaranın yalnız ilk görünüşü alınır ve bunlar artan sırada olmalıdır; sorun metni `Senaryo etiketleri sıralı değil: A → B`. Mesaj: etiketlenen her N için dosyada tırnakla başlayan `'Senaryo N:` metni (tek tırnak, çift tırnak ya da ters tırnak) bulunmalıdır; sorun metni `Senaryo N: hiçbir assert/throw mesajı 'Senaryo N:' ile başlamıyor`. `mdk-adim-kapi.mjs:74-90` `kapiIpucu`: `kapi_senaryo` dalında kapsam eksik ya da fazla değilse, diskteki eksik kapı dosyalarının `siraDenetle` sorun metni ipucuna aynen eklenir (ör. `Kapı denetimi: <sorun>. Bunu düzelt.`); bugünkü genel cümle sorun bulunamazsa kalır. Mevcut `test/kapi-devam` testi değişmeden yeşil kalmalı.
  - Kapı: `node test/senaryo-denetim.test.mjs` (Kabul senaryolarının hepsi denetlenir; kapıyı planlayıcı yazar)

- [x] 385. Kapı yazan model, koşturucunun kontrollerini bitirmeden önce kendisi çalıştırır
  - Kabul: Verilen etiketleri eksik ya da sırasız kapı dosyası, olunca `node kapi-denetle.mjs --adim N` çalışır, beklenen çıkış 1 ve sorun metni (eksik numara ya da sıra) yazılır; Verilen kod yazılmadan geçen kapı, olunca aynı komut çalışır, beklenen çıkış 1 ve "kod yazılmadan geçiyor" iletisi; Verilen sözdizimi temiz, senaryoları kapsayan ve kırmızı kapı, olunca aynı komut çalışır, beklenen çıkış 0 ve "temiz" iletisi; Verilen kapı üretim görevi, olunca istem kurulur, beklenen istemde adım numarasıyla öz-denetim komutu ve "bitirmeden çalıştır, temiz değilse düzelt" talimatı geçer
  - Kabul onayı: evet
  - Ne: `kapi-denetle.mjs:1-49`: dışa açık `kapiDenetimi({ blok, kapilar, kok })` eklenir. Sırayla eksik dosyayı (`kapi_eksik`), `.mjs` için `node --check`'i (`kapi_sozdizimi`), `kapsamDenetle` + `siraDenetle`'yi (`kapi_senaryo`, ileti sorun metni) ve kapı komutlarının kırmızılığını (`kabukKos`; yeşilse `kapi_yesil`, ileti "kod yazılmadan geçiyor") sınar; `{ neden, ileti }` ya da null döner. Yeni CLI kipi `--adim N [PLAN.md]`: bloğu `adimBlogu` ile alır, `kapiDenetimi`'yi koşar, sorun varsa iletiyi basıp 1, yoksa "temiz" basıp 0 ile çıkar. `mdk-adim-kapi.mjs:125-148`: aynı denetim `kapiDenetimi`'den gelir (tek kaynak); `kapi_kapsam` (başka dosyaya dokunma) burada kalır. `mdk-adim-kapi.mjs:113-121` kapı istemine şu satır eklenir: "Bitirmeden node <selfDir>/kapi-denetle.mjs --adim N çalıştır; temiz demiyorsa söylediğini düzelt ve yeniden çalıştır." `test/kapi-devam` ve `test/mdk-adim` testleri değişmeden yeşil kalmalı.
  - Bağlı: 384
  - Kapı: `node test/kapi-oz-denetim.test.mjs` (Kabul senaryolarının hepsi denetlenir; istem için `kapiUret`'e sahte `calistir` verilip istem yakalanır)

- [x] 386. Kapı ve kod görevine kendi rehberi eklenir ve rehberler opencode skill'i olarak kurulur
  - Kabul: Verilen kapı üretim görevi, olunca istem kurulur, beklenen `esit/mdk-kapi.SKILL.md` gövdesi (YAML başlığı olmadan) istemde geçer; Verilen kod görevi, olunca istem kurulur, beklenen `esit/mdk-kod.SKILL.md` gövdesi istemde, kapı rehberi istemde yok; Verilen `MDK_REHBER=0`, olunca kapı ya da kod istemi kurulur, beklenen hiçbir rehber metni yok; Verilen geçici HOME, olunca `node mdk-esitle.mjs` çalışır, beklenen `~/.config/opencode/skills/mdk-kapi/SKILL.md` ve `~/.config/opencode/skills/mdk-kod/SKILL.md` esit kaynaklarıyla aynı
  - Kabul onayı: evet
  - Ne: `mdk-rehber.mjs` (yeni, ~30 satır): `rehberMetni(gorev, { selfDir, env })`: `gorev === 'kapi'` için `esit/mdk-kapi.SKILL.md`, kod görevleri (`kod`, `eskale`, `mekanik`) için `esit/mdk-kod.SKILL.md`; dosyanın başındaki `---` YAML başlığını atar ve `## Rehber` başlığıyla döner; `env.MDK_REHBER === '0'` ise ya da dosya yoksa `''`. `mdk-adim-kapi.mjs:113-121` kapı istemine, `mdk-adim.mjs` kod istemi kurulumuna (`KURALLAR` ile aynı yerde, ~236 ve istem birleştirme satırı) `rehberMetni` eklenir. `mdk-esitle.mjs:13-18`: `ba-pm-bakis` kalıbıyla `esit/mdk-kapi.SKILL.md` ve `esit/mdk-kod.SKILL.md` dosyaları `~/.config/opencode/skills/<ad>/SKILL.md`'ye kopyalanır. Rehber metinlerini planlayıcı yazar (story öncesi commit); story yalnız düzeneği kodlar.
  - Bağlı: 385
  - Kapı: `node test/rehber-istem.test.mjs` (Kabul senaryolarının hepsi denetlenir; kod istemi `mdk-adim` sahte opencode kalıbıyla, `MDK_OPENCODE` sahte betiği istemi dosyaya yazar)

- [x] 387. Metrik kayıtları açık iyileştirmeleri taşır ve maliyet raporu bunları karşılaştırır
  - Kabul: Verilen kapı ya da kod denemesi, olunca metrik satırı yazılır, beklenen satırda `denetim: 2`, `ozdenetim` (0/1), `rehber` (0/1), kapı satırında da `okunan_dosya` ve `okunan_satir` alanları; Verilen `MDK_AB=rehber`, olunca tek ve çift numaralı iki story koşar, beklenen çift numaralıda `rehber: 1` ve rehber istemde, tek numaralıda `rehber: 0` ve rehber yok; Verilen iki gruba ait kapı ve kod satırları içeren `metrikler.jsonl`, olunca `node mdk-maliyet.mjs --verim --json` çalışır, beklenen her grup için deneme sayısı, kabul oranı, ilk denemede kabul oranı, ortalama token, maliyet, süre ve okunan dosya ile geçen kapı başına toplam maliyet (başarısız denemeler dahil) ve biten story başına toplam maliyet (kapı + kod + eskale); Verilen alanları olmayan eski satırlar, olunca rapor çalışır, beklenen bunlar "önce" grubunda sayılır ve rapor çökmez
  - Kabul onayı: evet
  - Ne: `mdk-rehber.mjs`: `rehberAcik(n, env)` eklenir: `MDK_REHBER === '0'` ise kapalı; `MDK_AB === 'rehber'` ise story numarası çiftse açık, tekse kapalı; yoksa açık. `rehberMetni` de buna uyar. `mdk-adim-kapi.mjs:150-153` kapı `yazMetrik` satırına ve `mdk-adim.mjs:432` kod `yazMetrik` satırına `denetim: 2`, `ozdenetim: env.MDK_OZDENETIM === '0' ? 0 : 1` (kapı istemindeki öz-denetim satırı da bu bayrağa uyar), `rehber: rehberAcik(...) ? 1 : 0` eklenir; kapı satırına `okunan_dosya`/`okunan_satir` (`olaylariTopla` zaten veriyor) eklenir. `mdk-maliyet.mjs`: yeni `--verim` kipi (`--gun N`, `--json` ile): satırları `denetim|ozdenetim|rehber` grubuna ayırır (alan yoksa "önce"), tabloyu basar. Başlığa `maliyet` alanının opencode liste fiyatı tahmini olduğu, Go aboneliğinin `fiyat.json`'dan ayrı geldiği yazılır.
  - Bağlı: 386
  - Kapı: `node test/maliyet-verim.test.mjs` (Kabul senaryolarının hepsi denetlenir; rapor geçici `metrikler.jsonl` ile, A/B için `rehberAcik` saf işlevi ve kapı istemi sahte `calistir` ile)

## Epic 102 — Yürütücüye proje kuralları: AGENTS.md'ye bağlı kalmadan her yürütücüye ulaşsın
- Durum: analiz

## Epic 103 — Verim raporu: geçen kapı başına maliyet boş çıkıyor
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
