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

## Epic 88 — epic'i koştur dedim mac'te böyle bir sürü aynı şeyi açmaya çalıştı sonra…
- Durum: gelistirme

- [ ] 393. Uygulama koşuyu ve panel sunucusunu Electron yerine PATH'teki gerçek node ile başlatır
  - Kabul: Verilen PATH'inde çalıştırılabilir `node` dosyası olan dizin, olunca `nodeBul(env)` çağrılır, beklenen o dosyanın tam yolu döner; Verilen PATH'inde `node` olmayan ya da yalnız çalıştırılamaz bir `node` dosyası olan ortam, olunca `nodeBul(env)` çağrılır, beklenen `null` döner; Verilen sahte `spawn` ve PATH'inde sahte çalıştırılabilir `node` olan `kosuYoneticisi`, olunca bir story koşturulur, beklenen `spawn` ilk argüman olarak o `node` yolunu alır ve ortamda `ELECTRON_RUN_AS_NODE` `'1'`dir; Verilen PATH'inde `node` olmayan aynı yönetici, olunca bir story koşturulur, beklenen `spawn` `process.execPath` ile çağrılır ve story çıktısında `node bulunamadı` geçen bir satır vardır
  - Kabul onayı: evet
  - Ne: `uygulama/kopru.mjs:1-19`: dışa açık `nodeBul(env = process.env)`: `env.PATH`'i `delimiter` ile böler, her dizinde `node` (Windows'ta `node.exe`) dosyası varsa ve çalıştırılabilirse (`accessSync(…, X_OK)`; Windows'ta varlığı yeter) ilk bulduğunun tam yolunu döner, yoksa `null`. `yolGenislet` kosu.mjs'ten kopru.mjs'e taşınır, kosu.mjs onu import edip aynı adla yeniden dışa açar (mevcut testler aynı yerden alır). `uygulamaBaslat` sunucu çocuğunu `nodeBul(yolGenislet(process.env)) ?? process.execPath` ile başlatır (Finder'dan açılan uygulamada PATH dar olduğu için önce genişletilir; ortam başka türlü değişmez). `uygulama/kosu.mjs:62-80` ve `216-222`: `storyBaslat` önce `nodeBul(env)` (env = mevcut `yolGenislet({...process.env, ELECTRON_RUN_AS_NODE: '1'})`), bulursa onu, bulamazsa `process.execPath`'i başlatır; bulamadığında story çıktısına `node bulunamadı: koşu Electron ile başlıyor` satırı eklenir. `nodeBul` kosu.mjs'e kopru.mjs'ten import edilir (kopru.mjs Electron'a ve mdk köküne bağımlı değildir).
  - Kapı: `node test/uygulama-node-yolu.test.mjs` — `test/uygulama-kosu.test.mjs` kalıbıyla (sahte adım betiği, `kosuYoneticisi({ spawn })` enjeksiyonu); sahte `node` geçici dizinde `chmod 755` ile yazılır, PATH yalnız o dizini (ya da boş dizini) içerir; Kabul senaryolarının hepsi `Senaryo N:` etiketiyle denetlenir; yalnız `Senaryo 1`–`Senaryo 4` etiketleri kullanılır (Kabul satırındaki 4 senaryo, aynı sırayla), Kabul dışı senaryo yazılmaz.

- [ ] 394. Test penceresi nöbetçiyle açılır: onu açan süreç nasıl ölürse ölsün pencere kapanır
  - Kabul: Verilen kendi süreç grubunda torunu olan uzun ömürlü bir çocuk ve onu `nobetciBaslat({ ebeveyn, cocuk })` ile izleten ebeveyn süreç, olunca ebeveyn SIGKILL ile öldürülür, beklenen 5 sn içinde çocuk ve torunu yaşamıyordur; Verilen aynı düzen, olunca çocuk kendiliğinden çıkar, beklenen nöbetçi süreci 5 sn içinde çıkmıştır; Verilen aynı düzen, olunca ebeveyn yaşamaya devam eder, beklenen 3 sn sonra çocuk hâlâ yaşıyordur
  - Kabul onayı: evet
  - Ne: Yeni `mdk-nobetci.mjs` (~60 satır): dışa açık `nobetciBaslat({ ebeveyn, cocuk, aralik = 500 })` kendini ayrık (`detached: true`, `stdio: 'ignore'`, `unref()`) bir Node süreci olarak başlatır (`process.execPath` + bu dosya + `ebeveyn cocuk aralik` argümanları) ve PID'ini döner. CLI kipi her `aralik` ms'de `process.kill(pid, 0)` ile yoklar: çocuk ölmüşse çıkar; ebeveyn ölmüşse `mdk-ortak.mjs` `agacOldur(cocuk, 'SIGTERM')`, 2 sn sonra hâlâ yaşıyorsa `agacOldur(cocuk, 'SIGKILL')`, sonra çıkar. Windows'ta `agacOldur` zaten `taskkill /T /F` kullanır.
  - Kapı: `node test/nobetci.test.mjs` — ebeveyn `node -e` ile başlatılır; çocuğu `detached: true` ile açar (çocuk bir torun `setInterval` süreci başlatır, PID'leri geçici dosyaya yazar) ve `nobetciBaslat`'ı çağırır; yaşam `process.kill(pid, 0)` ile denetlenir; test sonunda kalan PID'ler PID ile öldürülür; Kabul senaryolarının hepsi `Senaryo N:` etiketiyle denetlenir. Yalnız POSIX'te koşar (Windows'ta atlanır).

## Epic 92 — panodan yeni bir iş girdiğimde eğer, bu yapılacaklar listesindeki bir epic ile…
- Durum: analiz

## Epic 97 — bilgisayar takılıyordu. claude'ye araştırtım bir rapor yazdı. buna göre bir…
- Durum: analiz

## Epic 102 — Yürütücüye proje kuralları: AGENTS.md'ye bağlı kalmadan her yürütücüye ulaşsın
- Durum: analiz

## Epic 104 — Epic sonu sadelik raporu stage'de kalıp birleştirmeyi kilitliyor
- Durum: gelistirme
- Tartışma: epic/104
- Onay: evet

- [x] 391. İşçi birleştirmesi Epic sonu sadelik raporunu [x] commit'ine alır, ana kopyada stage'de iş bırakmaz
  - Kabul: Verilen `epic/9/is.md` (`## Sadelik öngörüsü` bloklu) ve Epic 9'un tek açık story'si 7, olunca `node mdk-isci.mjs 7` (sahte adım betiği), beklenen çıkış 0, `git status --porcelain` boş, HEAD konusu `adım 7: [x] işaretlendi (paralel)` ve HEAD dosyalarında `epic/9/is.md` var, dosyada sadelik raporu satırı yazılı; Verilen bu durumdan sonra Epic 10'un story'si 8 için ikinci işçi koşusu, olunca `node mdk-isci.mjs 8`, beklenen çıkış 0 ve `[x] 8` işaretli; Verilen Epic 9'da iki açık story (7, 8) ve `epic/9/is.md`, olunca yalnız 7 birleşir, beklenen `epic/9/is.md` bayt bayt aynı, ağaç temiz; Verilen motor `storySonucu(kok, n, ['story_basladi','story_birlesti'], { sahne: true })` Epic'i tamamlıyor, olunca dönüş okunur, beklenen `yollar` dizisi `epic/9/is.md` ve `.mdk/olaylar.jsonl` içerir
  - Kabul onayı: evet
  - Ne: `mdk-motor.mjs:298-308`: `storySonucu` son olayın `r.yollar`'ını (önceki olayların `sahnelenen`'i `ekYollar` ile zaten içinde) `{ ok: true, raporlar, yollar }` olarak döndürür; geriye uyumlu, diğer çağıranlar etkilenmez. `mdk-isci.mjs:148-157`: `[x]` commit'inin yol listesi `[...new Set([...sabit4, ...(m.yollar || [])])]` (diskte ya da git'te var olanlar) olur; commit `-- <yollar>` biçiminde kalır, ilgisiz stage'li iş commit'e girmez; `m.raporlar` satırları `yaz()` ile basılır. Kapı testi fikstürü `test/isci-motor.test.mjs` kalıbıyla kurulur (`depo`, `commit`, `kos`, sahte adım betiği, `MDK_KILIT`), `epic/<n>/is.md` `## Sadelik öngörüsü` blokludur (`test/epic-sonu-motor.test.mjs`'deki `IS` kalıbı), `MDK_INCELE_OTO=0` verilir.
  - Kapı: `node test/isci-rapor-commit.test.mjs` (Kabul senaryolarının hepsi denetlenir)

- [x] 392. İşçi birleştirmesi yalnız çakışan kirli yollarda durur, ilgisiz stage'li işi saklayıp geri yükler ve çıkış 10'da engeli tek satırda söyler
  - Bağlı: 391
  - Kabul: Verilen ana kopyada dalla ilgisiz `baska.txt` değişikliği stage'li, olunca `node mdk-isci.mjs 7`, beklenen çıkış 0, dalın `yeni.txt`'i HEAD'de, yeni commit'lerin hiçbirinde `baska.txt` yok, `git diff --cached --name-only` hâlâ `baska.txt` verir ve stage'deki blob koşu öncesiyle aynı, çıktıda tek satır `UYARI: ana kopyada ilgisiz commit edilmemiş iş var (baska.txt), dokunulmadı`; Verilen dalın değiştirdiği `yeni.txt` ana kopyada stage'li, olunca işçi koşar, beklenen çıkış 10, çıktıda `yeni.txt` adı ve `commit et ya da geri al, sonra: node mdk-isci.mjs birlestir 7` çözümü tek satırda, `.mdk-log/birlesim-bekliyor.json` 7 kaydında `engel` `["yeni.txt"]`, ana kopya dosyaları bayt bayt aynı; Verilen stage'li ya da kirli `PLAN.md` (dal dokunmasa da), olunca işçi koşar, beklenen çıkış 10 ve `engel` `PLAN.md` içerir; Verilen stage'de silinmiş izlenen `eski.txt` ve stage'e eklenmiş yeni `taslak.txt` (ikisi de dalla ilgisiz), olunca işçi birleştirir, beklenen çıkış 0, `git diff --cached --name-status` koşu öncesiyle aynı (`D eski.txt`, `A taslak.txt`), `taslak.txt` içeriği korunur
  - Kabul onayı: evet
  - Ne: `mdk-isci.mjs:74-80`: `bekleyenEkle(no, dal, engel = [])` kayda `engel` yazar. `mdk-isci.mjs:100-111`: `anaKirliEngelVarMi` yerine `anaKirliDurumu(anaHead, dal, epicNo)` → `{ engel, ilgisiz }`; kirli küme = stage'li (`git diff --cached --name-only -z`) ∪ izlenen kirli ∪ izlenmeyen; engel = dal dosyalarıyla çakışanlar (bugünkü önek kuralı) ∪ üstveri yolları (`PLAN.md`, `.mdk/olaylar.jsonl`, `yapilacaklar.json`, `PLAN-gecmis.md`, `epic/<epicNo>/`; `epicNo` `epicBlogu(plan, no)` (`mdk-ortak.mjs:27`) başlığından); kalanı ilgisiz. `mdk-isci.mjs:137-162` (`birlestirDeneme`): engel doluysa `adım N: ana kopya meşgul, birleştirmeye hazır (dal)` ve `engel: a, b — commit et ya da geri al, sonra: node mdk-isci.mjs birlestir N` basılır, `bekleyenEkle(no, dal, engel)`, çıkış 10; değilse stage'li ilgisiz kayıtlar `stageSakla()` ile saklanır, cherry-pick + motor + `[x]` commit'inden sonra `finally` içinde `stageGeriYukle()` (çıkış 9 ve hata yolları dahil), kirli ilgisiz dosya varsa tek satır `UYARI` basılır. Yeni yardımcılar aynı dosyada (~40 satır): `stageSakla()` `git diff-index --cached -z HEAD` ham çıktısından kayıt çıkarır, sonra `git reset -q -- <yollar>`; `stageGeriYukle(kayit)` A/M için `yeniMod yeniSha\tyol`, D için `0 0000…\tyol` satırlarını `git update-index --index-info` stdin'ine verir. `uygulama/kosu.mjs`'e dokunulmaz; mevcut `test/mdk-isci.test.mjs` Senaryo 3 (izlenmeyen kirli `yeni.txt` dalla çakışır → 10) geçmeye devam eder.
  - Kapı: `node test/isci-stage-esnek.test.mjs` (Kabul senaryolarının hepsi denetlenir)

## Epic 105 — Paralel tavan: eşzamanlı story sayısını makine yüküne göre sınırla
- Durum: analiz

## Epic 106 — pano'dan mevcutta'ki tüm epicleri yönetebileceğim bir claude chat'i terminalde…
- Durum: gelistirme

- [x] 389. Terminal yöneticisi Epic'ten bağımsız "genel" proje oturumu açar
  - Kabul: Verilen boş proje, olunca `ac({ epic: 'genel', istem, kip: 'normal' })` çağrılır, beklenen claude argümanlarında `--permission-mode` yok, `--session-id <yeni kimlik>` var, istem son argüman ve `epic/genel/oturum.json` `{ oturum: <kimlik> }` içerir; Verilen genel açılış, olunca `--settings` ile verilen JSON okunur, beklenen PreToolUse'da yalnız `Edit|Write|MultiEdit|Bash` eşleyicili `mdk-koruma.mjs` kancası var, `ExitPlanMode` eşleyicisi Pre'de ve Post'ta yok, aynı yöneticide Epic 7 açılışında ise `ExitPlanMode` kancaları durur; Verilen `epic/genel/oturum.json`'da kayıtlı kimlik ve kapanmış terminal, olunca `ac({ epic: 'genel', devam: true, kip: 'normal', istem: 'X' })`, beklenen argümanlar `--resume <kayıtlı>` içerir ve `X` geçmez, kayıt yokken aynı çağrı yeni `--session-id` ve `X` ile başlar; Verilen açık Epic 7 ve genel terminalleri, olunca `yaz('genel', 'a')` ve `durdur('genel')`, beklenen yalnız genel süreç yazı alır ve öldürülür, `acikMi(7)` true kalır
  - Kabul onayı: evet
  - Ne: `uygulama/terminal.mjs:41-119`: `const GENEL = 'genel'` ve dışa açık `GENEL_ANAHTAR`. `kancaAyarYaz(epic)` anahtar `genel` ise PreToolUse'a yalnız koruma kancasını yazar, PostToolUse boş dizi (ExitPlanMode Pre/Post yok); diğer anahtarlarda bugünkü içerik aynen. `ac`'ta `kayitli && istem && kip !== 'plan'` dalı `genel` için istemi eklemez (devamda açılış istemi yinelenmez). Oturum dosyası yolu değişmez (`epic/genel/oturum.json`, gitignore'da). `ana.mjs` ve `preload.cjs`'e dokunulmaz. Kapı testi mevcut terminal testindeki sahte pty kalıbını kullanır; gerçek claude çağrılmaz.
  - Kapı: `node test/uygulama-genel-oturum.test.mjs` (Kabul senaryolarının hepsi denetlenir)

- [x] 390. Pano'dan açılan Proje sohbeti ekranı genel terminali bağlar, sürdürür ve sıfırlar
  - Kabul: Verilen Pano çizimi, olunca `panoHtml(veri)` üretilir, beklenen `data-sohbet-ac` öznitelikli "Proje sohbeti" düğmesi var; Verilen sahte DOM'lu `ekraniKur` ve Pano, olunca `[data-sohbet-ac]` tıklanır, beklenen orta bölme HTML'inde `id="terminal-kap"` ve `data-anahtar="genel"` var ve sağ bölmede `data-sohbet="ac"` ("Oturumu aç") ile `data-sohbet="yeni"` ("Yeni sohbet") düğmeleri var; Verilen sohbet ekranı, olunca "Oturumu aç" tıklanır, beklenen `mdk.terminal.ac` bir kez `{ epic: 'genel', devam: true, kip: 'normal' }` ve `node mdk-epic.mjs durum` içeren istemle çağrılır; Verilen açık genel oturum, olunca "Yeni sohbet" tıklanır, beklenen önce `mdk.terminal.durdur({ epic: 'genel' })` sonra `ac` `devam: false` ile çağrılır, Pano'ya dönüp yeniden "Proje sohbeti" açılınca `ac` yeniden çağrılmaz
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/sohbet.mjs` (yeni, ~40 satır, DOM'a dokunmaz): `SOHBET_ANAHTAR = 'genel'`, `sohbetIstemi()` (Türkçe açılış: "MDK projesinin genel sohbetisin; tüm Epic'leri ve projeyi konuşuruz. Önce `node mdk-epic.mjs durum` çalıştır ve kısaca özetle. PLAN.md ve Epic akışı komutları koruma altında; story yazma/onay uygulamadan yapılır."), `sohbetOrtaHtml()` (`<h1>Proje sohbeti</h1><div id="terminal-kap" class="terminal-kap" data-anahtar="genel"></div>`), `sohbetSagHtml()` (iki `wa-button`: `data-sohbet="ac"` "Oturumu aç", `data-sohbet="yeni"` "Yeni sohbet"). `uygulama/ekran/pano.mjs:126-141` `panoHtml` başlığın altına, `<form>` dışında `<wa-button type="button" data-sohbet-ac>Proje sohbeti</wa-button>` (menüye dokunulmaz: menü testleri beş düğme sayar). `uygulama/ekran/ekran.mjs`: `sohbetGoster()` (`ekranGoster` kalıbı, ~352-395 yanına): `gorunum = { tur: 'sohbet' }`, `sohbetKapat()`, `solYaz(d, null, 'pano')`, orta/sağ yazılır, `mdk.terminal` varsa `sohbetBirak = terminalBagla({ kap, mdk, epic: SOHBET_ANAHTAR })`; `gorunumYenile` (~452) `sohbet` türünde sohbeti yeniden çizmez (terminal bağı korunur); orta tıklama dinleyicisi (~619) `[data-sohbet-ac]` → `sohbetGoster()`; sağ tıklama dinleyicisi (~510) `data-sohbet="ac"` → `terminal.ac({ epic: SOHBET_ANAHTAR, istem: sohbetIstemi(), devam: true, kip: 'normal', cols: 100, rows: 30 })`, `"yeni"` → önce `terminal.durdur`, sonra aynı `ac` `devam: false`; hata sağ bölmede metin olarak yazılır. Kapı testi, mevcut ekran testlerindeki sahte DOM/mdk kalıbını kullanır ve `mdk.terminal` çağrılarını kaydeder (sahte DOM'da xterm kurulmaz; bağ `data-anahtar` ile denetlenir).
  - Kapı: `node test/uygulama-sohbet-ekran.test.mjs` (Kabul senaryolarının hepsi denetlenir)

## Epic 107 — İptal edilen Epic durum listesinde açık iş gibi görünüyor
- Durum: analiz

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
