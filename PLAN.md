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
  - Kapı: `node test/uygulama-node-yolu.test.mjs` — `test/uygulama-kosu` testindeki kalıpla (sahte adım betiği, `kosuYoneticisi({ spawn })` enjeksiyonu); sahte `node` geçici dizinde `chmod 755` ile yazılır, PATH yalnız o dizini (ya da boş dizini) içerir; Kabul senaryolarının hepsi `Senaryo N:` etiketiyle denetlenir; yalnız `Senaryo 1`–`Senaryo 4` etiketleri kullanılır (Kabul satırındaki 4 senaryo, aynı sırayla), Kabul dışı senaryo yazılmaz.

- [x] 394. Test penceresi nöbetçiyle açılır: onu açan süreç nasıl ölürse ölsün pencere kapanır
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

## Epic 105 — Paralel tavan: eşzamanlı story sayısını makine yüküne göre sınırla
- Durum: gelistirme

- [x] 395. Makine çapında yük yuvası: yukTavani, yukAl/birak
  - Kabul: Verilen MDK_YUK_TAVAN=2 ve iki yuva başka canlı süreçlerde dolu, üçüncü sürecin yukAl çağrısı olunca, beklenen biri bırakana kadar bekler sonra alır; Verilen yuva dosyasındaki PID ölü, yukAl çağrısı olunca, beklenen o yuva hemen geri alınır; Verilen MDK_YUK_TUTULU=1 ya da yuvalar dolu ve MDK_YUK_BEKLE=1, yukAl çağrısı olunca, beklenen ilkinde beklemeden boş birak, ikincisinde ~1 sn sonra 'yük yuvası' geçen hata; Verilen MDK_YUK_TAVAN yok/'x'/'0', yukTavani çağrısı olunca, beklenen max(1, min(3, floor(os.cpus().length/2)))
  - Kabul onayı: evet
  - Ne: `mdk-yuk.mjs:1-80` yeni modül. `yukTavani(env)`; `yukAl({ ad, dizin, tavan, beklerken })`, eşzamanlı (sync): `<dizin>/<ad>-<i>.pid` dosyasını `wx` bayrağıyla atomik oluşturur. Ölü PID'yi (`process.kill(pid,0)` ESRCH) yeniden okuyup hâlâ aynıysa siler ve yeniden dener. Boş yuva yoksa `Atomics.wait` ile ~300 ms uyuyup dener; `MDK_YUK_BEKLE` (varsayılan `SURE`, o da yoksa 600) sn dolunca hata fırlatır. `MDK_YUK_TUTULU=1` ise boş `birak` döner. `{ birak }` döner, `process.on('exit')` ile de bırakır. `yukDizini(env)` = `MDK_KILIT || ~/.cache/mdk` + `/yuk`.
  - Kapı: `node test/yuk-yuva.test.mjs`

- [ ] 396. Regresyon yük yuvası içinde koşar; kararsız test tek tek yeniden denenir
  - Bağlı: 395
  - Kabul: Verilen MDK_YUK_TAVAN=1 ve iki süreç (sahte hepsi.mjs başlangıç/bitiş zamanını dosyaya yazar), aynı anda regresyonKos çağrısı olunca, beklenen iki aralık çakışmaz; Verilen MDK_YUK_TAVAN=3 ve iki süreç HEPSI_YOLLAR='uygulama/x.mjs' ile, aynı anda regresyonKos çağrısı olunca, beklenen e2e yuvası yüzünden aralıklar çakışmaz; Verilen sahte hepsi.mjs 'BAŞARISIZ: test/a.test.mjs' basıp 1 ile çıkıyor ve test/a.test.mjs tek başına 0 dönüyor, regresyonKos çağrısı olunca, beklenen ok true ve metinde 'KARARSIZ: test/a.test.mjs'; Verilen test/a.test.mjs tek başına da 1 dönüyor, olunca, beklenen ok false ve metinde 'BAŞARISIZ: test/a.test.mjs'
  - Kabul onayı: evet
  - Ne: `mdk-yuk.mjs:80-130` `regresyonKos({ kok, hepsi, env, beklerken })`: e2e koşacaksa (`env.HEPSI_HIZLI!=='1'` ya da `HEPSI_YOLLAR`'da `uygulama/`) önce `e2e` yuvasını (tavan 1), sonra genel yuvayı alır. Çocuk ortama `MDK_YUK_TUTULU=1` koyar. `node <hepsi>` koşar; kırmızıysa `BAŞARISIZ: (\S+)` dosyalarını tek tek `node <t>` ile, `hepsi.mjs:41-42` ortamıyla (`MDK_INCELE_OTO=0`, `MDK_AB`/`MDK_REHBER`/`MDK_OZDENETIM` silinmiş) yeniden koşar. `{ ok, metin, kararsiz[] }` döner ve yuvaları ters sırada bırakır. Yuva hatası `{ ok:false, metin: hata }` olur. `mdk-adim.mjs:197-216` `regresyon()` .mjs dalında `regresyonKos`'u kullanır; yuva beklenirken `yazDurum('',0,'yuk_bekliyor')`. `mdk-isci.mjs:168-176` rebase sonrası regresyon da `regresyonKos` ile koşar.
  - Kapı: `node test/yuk-regresyon.test.mjs`

- [x] 397. CLI mdk-paralel.mjs kayan havuzla MDK_PARALEL_TAVAN'a uyar
  - Kabul: Verilen MDK_PARALEL_TAVAN=1 ve iki ayrı dosyalı story (sahte opencode başlangıç/bitiş zamanını yazar), mdk-paralel.mjs 1 2 koşusu olunca, beklenen iki koşu aralığı çakışmaz, ikisi de ana dala alınır, çıkış 0; Verilen MDK_PARALEL_TAVAN='x', aynı koşu olunca, beklenen iki story aynı anda başlar (aralıklar çakışır), çıkış 0
  - Kabul onayı: evet
  - Ne: `mdk-paralel.mjs:25-37` `Promise.all` yerine en çok `tavan` işçi açık tutan kayan havuz; `tavan` = `MDK_PARALEL_TAVAN` pozitif tam sayıysa o, değilse 5. Birleştirme sırası (`:46-56`) değişmez.
  - Kapı: `node test/paralel-tavan-cli.test.mjs`

- [x] 398. Uygulama ayar.json yukTavan değerini koşulara MDK_YUK_TAVAN olarak geçirir
  - Kabul: Verilen ayar.json {yukTavan:2}, ayarOku çağrısı olunca, beklenen yukTavan 2; Verilen değer yok/0/'x', ayarOku çağrısı olunca, beklenen null ve ayarYaz verilmeyen yukTavan'ı korur; Verilen kosuYoneticisi({ yukTavan: () => 2, spawn: sahte }), story başlatılması olunca, beklenen sahte spawn'a giden env.MDK_YUK_TAVAN '2'; yukTavan null dönerse env'de MDK_YUK_TAVAN anahtarı yok
  - Kabul onayı: evet
  - Ne: `uygulama/ayar.mjs:7-38` `yukTavan` alanı (pozitif tam sayı ya da null) okuma/yazma/koruma; `uygulama/kosu.mjs:80-90` `yukTavan = () => null` seçeneği, `:215-222` env'e koşullu `MDK_YUK_TAVAN`; `uygulama/ana.mjs:125-128` `yukTavan: () => ayarOku(ayarDosyasi()).yukTavan`.
  - Kapı: `node test/yuk-tavan-ayar.test.mjs`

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
