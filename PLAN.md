# MDK (MM Development Kit)

Amaç: Claude planlar, OpenCode (Go aboneliği modelleriyle) geliştirir; kalite kapıdan geçerek garanti edilir.
Bu plan bu aracın kendi canlı kontrol panelini ve etki görünümünü yapar.

Yürütücü: opencode
Modeller: opencode/deepseek-v4.1-flash-free, opencode/mimo-v2.6-flash-free
Görev kod: opencode-go/deepseek-v4.1-flash, opencode/mimo-v2.6-flash-free
Görev tasarim: opencode-go/deepseek-v4.1-flash
Görev persona: agy/gemini-4-carbon-medium, agy/gemini-4-hydrogen-medium
Görev kapi: opencode-go/deepseek-v4.1-flash
Görev inceleme: opencode-go/deepseek-v4.1-flash
Görev eskale: opencode/mimo-v2.6-flash-free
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

## Epic 78 — pano ekranına MDK amblemi koy
- Durum: analiz

## Epic 79 — Epic ekranı kararları uçtan uca ve Epic iptali
- Durum: gelistirme

- [x] 355. Motor: Epic kararı, iletim ve iptal olayları
  - Kabul: Verilen olay günlüğü, olunca `indirge` koşar, beklenen sonuç senaryo 9, 14 ve 17'deki durumdur: `epicler[n].kararlar` dizisi `[{ts,tur,metin,iletildi}]`; `iptal` Epic'e `story_gecti` gelince Epic `iptal` kalır; `iptal → iptal` geçişi reddedilir. Ayrıca `panel/plan.mjs epicDurum`, `- Durum: iptal` ve bütün adımları bitmiş bir kategori için `iptal` döner.
  - Kabul onayı: evet
  - Ne: `mdk-fsm.mjs:5-90`:
    - `EPIC_GECIS`'e `iptal` eklenir. `EPIC_IZIN`'de `arsiv` dışındaki terminal olmayan her durumdan (`tamamlandi` hariç) `iptal`'e geçilebilir; `iptal: new Set()`.
    - `PLAN_DURUM.iptal = 'iptal'`.
    - `HEDEF`'e şunlar eklenir: `epic_karar_alindi: null`, `karar_iletildi: null`, `epic_iptal_edildi: 'iptal'`, `story_iptal_edildi: 'iptal'`.
  - `mdk-fsm.mjs:105-230` indirgeyici:
    - `epic_karar_alindi` olayı `epic.kararlar`'a `{ts,tur,metin,iletildi:false}` ekler.
    - `karar_iletildi {no,ts}` olayı eşleşen kaydı `iletildi:true` yapar.
    - `epic_iptal_edildi` olayı Epic'i `iptal` yapar.
    - `story_iptal_edildi` olayı yalnız terminal olmayan story'yi iptal eder.
    - `epicTamam`, `iptal` olan Epic'e dokunmaz.
    - `mdk-fsm.mjs:233-290` `gecisDenetle`: iki kayıt olayı yalnız Epic varken geçer.
  - `panel/plan.mjs:163-170`: `epicDurum` önce `kat.durum === 'iptal'`'e bakar.
  - Kapı: `node test/epic-iptal-fsm.test.mjs`. Senaryo 9, 14 ve 17 elle kurulan olay dizileriyle denetlenir; ayrıca `epicDurum({durum:'iptal', adimlar:[{bitti:true}]}) === 'iptal'` denetlenir.

- [x] 356. Sunucu: karar olayı ve is.md kaydı, iletim kaydı, çift iletim önlemi
  - Bağlı: 355
  - Kabul: Verilen geçici bir depo ve analizdeki bir Epic, olunca `/api/karar`'a `{epic, tur:'yorum', metin}` gönderilir, beklenen tek yeni commit'te `.mdk/olaylar.jsonl`'a `epic_karar_alindi` yazılır ve `epic/<no>/is.md` sonundaki `## Kararlar` bölümüne (yoksa açılır) `- YYYY-AA-GG SS:DD · yorum: <metin>` satırı eklenir; Verilen aynı Epic, olunca sırayla notlu `red`, `onay` ve `figma` kararları gönderilir, beklenen her biri için olay ve is.md satırı yazılır ve Epic durumu değişmez; Verilen kaydedilmiş bir karar, olunca `/api/karar-iletildi {epic, ts}` çağrılır, beklenen `karar_iletildi` olayı yazılır ve `/api/epic?no=` yanıtındaki `kararlar` kaydı `iletildi:true` olur; Verilen iptal edilmiş bir Epic, olunca `/api/karar` ile karar gönderilir, beklenen 404 döner, iletide `iptal` geçer ve olay yazılmaz; Verilen terminale iletilmiş (`iletildi`) bir karar, olunca `karar-bekle --bir-kez` koşar, beklenen o karar basılmaz
  - Kabul onayı: evet
  - Ne:
    - `panel/karar.mjs:1-60`: saf `isMdKararSatiri(metin, karar)` yardımcısı eklenir. Satır biçimi `- YYYY-AA-GG SS:DD · tur[: metin]` olur, yeni satırlar boşluğa düzleşir.
    - `panel/sunucu.mjs:178-265` `kararAl`:
      - `tamamlandi` gibi `iptal` de reddedilir.
      - `kararEkle` sonrası `yazVeUygula(kok, {tur:'epic_karar_alindi', varlik:'epic', veri:{no, tur, metin, ts}}, {ekYollar:['epic/<no>/is.md'], yaz})` çağrılır; `yaz`, is.md'ye satırı ekler.
      - Adım (`no`) kararları bugünkü gibi kalır.
    - `panel/sunucu.mjs:1140-1150`: `POST /api/karar-iletildi` yolu eklenir; aynı yazma izni ve JSON denetimi uygulanır.
    - `panel/sunucu.mjs:1362-...`: `/api/epic` yanıtına `kararlar` (olay durumundan) eklenir.
    - `karar-bekle.mjs:24-40` `tara`: `indirge(olaylariOku(kok).olaylar)` ile `iletildi` olan `(epic, ts)` çiftleri atlanır; işaret yine ilerler.
  - Kapı: `node test/epic-karar-olay.test.mjs`. Geçici depoda sunucu başlatılır. Dört karar türü için olay, commit sayısı ve is.md satırı, iletildi yolu, `/api/epic` alanı, iptal Epic'e 404 ve `karar-bekle --bir-kez` çıktısı denetlenir.

- [x] 357. Ekran: karar geçmişi ve terminale iletim
  - Bağlı: 356
  - Kabul: Verilen terminali açık bir Epic (`mdk.terminal.tampon({epic}).acik === true`), olunca karar kutusundan yorum gönderilir ve kayıt başarılı döner, beklenen `mdk.terminal.yaz({epic, veri:'epic <no> yorum: <metin>\r'})` çağrılır, ardından `/api/karar-iletildi` çağrılır ve karar geçmişinde "İletildi" görünür; Verilen terminali kapalı bir Epic, olunca karar gönderilir, beklenen `terminal.yaz` çağrılmaz ve karar geçmişinde "Bekliyor" görünür; Verilen 2 bekleyen karar, olunca yeni oturum açılır (`oturumBaslat`, devam değil), beklenen açılış isteminin sonunda `Bekleyen kararlar:` satırları vardır ve ikisi için de `/api/karar-iletildi` çağrılır; Verilen 1 bekleyen karar, olunca oturum `devam` ile açılır, beklenen karar açılıştan hemen sonra değil `terminal.veri` ile gelen ilk parçadan sonra bir kez yazılır, ardından `/api/karar-iletildi` çağrılır; Verilen biri bekleyen kararlı iki Epic, olunca Epic listesi çizilir, beklenen yalnız kararı bekleyen öğede "Karar bekliyor" rozeti vardır
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/epic.mjs:110-130`, 133-136 ve 294-345: saf `kararGecmisiHtml(kararlar)` eklenir: zaman · tür · metin · rozet; boşsa "Karar yok". Bu HTML karar bölümüne konur.
    - `epicListesi`'ne `kararBekliyor` eklenir; rozeti `epicListeHtml` çizer.
    - Saf `kararSatiri(epic, karar)` eklenir; çıktısı `karar-bekle` ile aynı biçimdedir.
    - `uygulama/ekran/ekran.mjs:340-360`, 436-460 ve 602-625:
      - Karar başarıyla kaydedilince `mdk.terminal.tampon({epic}).acik` ise terminale yazılır ve iletildi işaretlenir.
      - `oturumBaslat` yeni açılışta bekleyenleri isteme ekler. `devam` açılışında bekleyenler ilk veri parçasında bir kez yazılır.
  - Kapı: `node test/epic-karar-iletim.test.mjs`. Sahte `mdk` köprüsü (api, terminal.yaz, tampon, veri, ac kaydı) ve sahte DOM ile ekran modülü koşulur. Kabul senaryolarının hepsi denetlenir; `kararGecmisiHtml` çıktısındaki rozetler de denetlenir.

- [x] 358. İptal çekirdeği: `mdk-iptal.mjs`, CLI, arşiv, koruma
  - Bağlı: 355
  - Kabul: Verilen geçici depoda story'leri `birlesti` ve `bekliyor` olan bir Epic, olunca `epicIptal(kok, no)` çağrılır, beklenen tek commit oluşur, olaylar önce bekleyen her story için `story_iptal_edildi` sonra `epic_iptal_edildi` olur, PLAN'da yalnız biten story kalır, bölümde `- Durum: iptal` yazar ve `epic/<no>/iptal/storyler.md` silinen blokları içerir; Verilen story'si `kosuyor` olan bir Epic, olunca `epicIptal` çağrılır, beklenen "önce koşuyu durdur" hatasıyla reddedilir ve hiçbir dosya değişmez; Verilen zaten iptal ya da tamamlanmış bir Epic, olunca `epicIptal` çağrılır, beklenen reddedilir ve hiçbir dosya ya da olay değişmez; Verilen `- Durum: iptal` olan story'siz bir Epic bölümü, olunca `arsivle` koşar, beklenen bölüm `PLAN-gecmis.md`'ye taşınır; Verilen planlayıcı komutu `node mdk-epic.mjs iptal 3`, olunca `mdk-koruma` denetler, beklenen komut reddedilir
  - Kabul onayı: evet
  - Ne:
    - Yeni `mdk-iptal.mjs` (~90 satır) `export async function epicIptal(kok, no)` sağlar:
      - İndirgenmiş durum denetlenir.
      - Bitmemiş story blokları `adimBlogu` (`mdk-ortak.mjs`) ile toplanır.
      - `yazVeUygula` (`mdk-motor.mjs`) ile `yaz` içinde kayıt dosyası yazılır ve PLAN'dan bloklar silinir.
      - `ekYollar:['epic/<no>/iptal']` verilir.
      - Story olayları önce, Epic olayı sonra gelir.
    - `mdk-epic.mjs:400-470`: `iptal <no>` komutu `epicIptal`'i çağırır.
    - `mdk-arsiv.mjs:28-52`: bölümde `- Durum: iptal` varsa `bitmis` sayılır; adımsız olsa da taşınır.
    - `mdk-koruma.mjs:24`: kalıba `iptal` eklenir.
  - Kapı: `node test/epic-iptal.test.mjs`. Geçici git deposunda göç + PLAN + olaylar kurulur. Kabul senaryolarının hepsi denetlenir; kayıt dosyasının içeriği de denetlenir.

- [x] 359. Koşu: tek story durdurma, kodu yama olarak saklama, iptal yolu
  - Bağlı: 358
  - Kabul: Verilen sahte işçiyle iki story (355, 360) koşuyor, olunca `kosu.durdurNo([355])` çağrılır, beklenen yalnız 355'in süreci öldürülür ve 360 `calisanlar`'da kalır; Verilen worktree'sinde commit'li değişiklik olan `mdk/355` dalı, olunca `durdurNo([355])` biter, beklenen `git diff <ana>...mdk/355` çıktısı `epic/<epic>/iptal/355.patch`'e yazılır, worktree ve `mdk/355` dalı silinir; Verilen koşan story'si olmayan bir Epic, olunca `POST /api/epic-iptal {epic}` çağrılır, beklenen 200 döner ve Epic `iptal` olur; Verilen koşan story'si olan bir Epic, olunca `POST /api/epic-iptal {epic}` çağrılır, beklenen 409 döner ve Epic değişmez
  - Kabul onayı: evet
  - Ne:
    - `uygulama/kosu.mjs:340-410`:
      - `durdurNo(nolar)` eklenir: yalnız seçilen `calisanlar` öldürülür, `sira`'dan çıkarılır.
      - Kapanış beklendikten sonra her story için koşu kaydından (`kosuKayitlari`, `mdk-uzlas.mjs`) `dal`/`worktree` okunur.
      - Yama `epic/<epic>/iptal/<no>.patch`'e yazılır.
      - `uzlastir(kok)` çağrılır; ardından `git branch -D mdk/<no>` yapılır.
      - Koşu kaydı yoksa (`MDK_ANA_KOPYA=1` ile ana kopyada koşu) durdurulur, yama alınmaz ve uyarı döner. Yürütücü önce `mdk-adim.mjs`'in sinyalde çalışma kopyasını nasıl bıraktığını okur ve bunu kodda yorum olarak belirtir.
    - `uygulama/ana.mjs:128-131` ve `uygulama/preload.cjs:38-42`: `kosu:durdurNo` IPC'si eklenir.
    - `panel/sunucu.mjs`: `POST /api/epic-iptal` yolu eklenir.
  - Kapı: `node test/kosu-durdur-no.test.mjs`. Geçici depo + gerçek `git worktree` + sahte işçi (uyuyan süreç ve koşu kaydı) kurulur. Seçici durdurma, yama dosyası, dal ve worktree silinmesi, 360'ın sürmesi ve `/api/epic-iptal` 409/200 denetlenir.

- [x] 360. Ekran: "Epic'i iptal et" düğmesi, onay penceresi, soluk liste
  - Bağlı: 357, 359
  - Kabul: Verilen Epic'in story 355'i `mdk.kosu.durum().calisanlar` içinde, olunca "Epic'i iptal et" düğmesine basılır, beklenen onay penceresi açılır ve metninde "Story 355 koşuyor" yazar; Verilen bu pencere açık, olunca kabul edilir, beklenen önce `kosu.durdurNo([355])` sonra `/api/epic-iptal` çağrılır; Verilen pencere açık, olunca Vazgeç'e basılır, beklenen hiçbir API ve `durdurNo` çağrılmaz; Verilen koşan story'si olmayan bir Epic, olunca iptal düğmesine basılıp kabul edilir, beklenen pencere yine açılır ve yalnız `/api/epic-iptal` çağrılır; Verilen biri `durum:'iptal'` olan Epic listesi, olunca liste çizilir, beklenen iptal Epic `iptal` sınıfı ve "İptal" rozeti taşır ve en sonda durur; Verilen iptal edilmiş bir Epic'in ekranı, olunca çizilir, beklenen karar kutusu ve iptal düğmesi yoktur
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/epic.mjs:20-27` ve 110-136: `epicAsamasi` `iptal`'i `tamamlandi`'dan önce döner. `epicListesi` iptalleri sona sıralar. `epicListeHtml` sınıf ve rozeti çizer. Saf `iptalOnayMetni(calisanNolar)` eklenir. `epicKararHtml`'e `data-epic-iptal` düğmesi (variant danger) eklenir.
    - `uygulama/ekran/ekran.mjs:436-460`: `wa-dialog` (onay/vazgeç) açılır ve yukarıdaki sıra uygulanır.
    - `uygulama/ekran/stil.css`: `.epic-sec.iptal { opacity:.5 }` eklenir.
  - Kapı: `node test/epic-iptal-ui.test.mjs`. Sahte köprü (`kosu.durum`, `kosu.durdurNo`, `api` çağrı sırası) ve sahte DOM ile pencere metni, kabul/vazgeç sırası, liste sınıfı, rozet ve sıralama denetlenir.
  - İncele: evet

## Epic 80 — Persona tartışmasını uygulamada deneyimlemek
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

## Epic 87 — bir epic açıldı, ancak işlem yapılmadı sonradan girdim. termianl kapalı…
- Durum: analiz

## Epic 88 — epic'i koştur dedim mac'te böyle bir sürü aynı şeyi açmaya çalıştı sonra…
- Durum: analiz

## Epic 89 — Başarısız denemede emek korunsun
- Durum: gelistirme

- [x] 361. Kapı üretimi: süre dolunca değerlendir, doğru kırmızıda bitir, etiketli ve sıralı vakalar, deneme hakkı ve devam
  - Kabul: Verilen geçerli ve kırmızı kapı dosyasını yazıp `{neden:'sure'}` dönen sahte `calistir`, olunca `kapiUret` koşar, beklenen dosya sözdizimi, kapsam, senaryo ve kırmızılık denetimlerinden geçer ve kapı commit edilir; Verilen ilk çağrıda iki senaryodan yalnız birini etiketleyen, ikinci çağrıda dosyayı diskte bulup eksik etiketi ekleyen sahte `calistir` ve tek kapı modeli, olunca `kapiUret` koşar, beklenen ikinci çağrıdan önce dosya silinmemiştir, ikinci istem eksik senaryo numarasını içerir ve kapı kabul edilir; Verilen herhangi bir kapı adımı, olunca kapı istemi kurulur, beklenen istem testin adımın henüz yazılmamış davranışı yüzünden kırmızı olunca bitirilmesini, yalnız testin kendisi çökünce düzeltilmesini söyleyen kuralı içerir; Verilen istenen kapı dosyasının yanında başka bir dosyayı da değiştiren sahte `calistir`, olunca deneme reddedilir, beklenen başka dosya geri alınır, kapı dosyası sonraki denemeye kalır ve ipucu yalnız istenen dosyanın yazılabileceğini söyler; Verilen hiçbir dosya yazmadan süresi dolan sahte `calistir`, olunca `kapiUret` koşar, beklenen sonuç null olur ve çalışma ağacı temiz kalır; Verilen senaryo etiketleri dosyada 1, 3, 2 sırasıyla duran ya da bir senaryonun hiçbir assert mesajı `Senaryo N:` ile başlamayan kapı yazan sahte `calistir`, olunca `kapiUret` koşar, beklenen kapı reddedilir ve sonraki istem sıra ya da mesaj kuralını söyler
  - Kabul onayı: evet
  - Ne: `mdk-adim-kapi.mjs:66-139` `kapiUret`:
    - Model döngüsünün içine model başına `ctx.deneme ?? 2` deneme eklenir; `kd` her denemede artar, metrik satırı denemeyi yazar.
    - `r.neden === 'sure'` iken istenen dosyaların hepsi diskteyse `kneden` boşaltılır ve dosya normal denetimlere (`kapi_kapsam`, `kapi_sozdizimi`, `kapi_senaryo`, `kapi_yesil`) girer; dosya yoksa `kneden = 'sure'` kalır.
    - Başarısız denemede: `kapi_sozdizimi`, `kapi_senaryo`, `kapi_yesil` ve süre nedenlerinde istenen kapı dosyası silinmez, yalnız başka dosyalar geri alınır (`git checkout`/`git clean`, kapı dosyası hariç). `kapi_kapsam`'da başka dosyalar geri alınır, kapı dosyası kalır. `kapi_eksik` ve sağlayıcı nedenlerinde bugünkü gibi temizlenir.
    - Sonraki denemenin istemine nedene göre ipucu eklenir: eksik ya da fazla senaryo numaraları (`kapsamDenetle`), sözdizimi hatası, "kod yazılmadan geçti, davranışı sınamıyor", "yalnız şu dosyaya yaz". Dosya diskteyse "dosya duruyor, üzerinden düzelt" denir.
    - Kapı istemine (`kistem`) sabit kural eklenir: "Testi bir kez koş. Adımın henüz yazılmamış davranışı yüzünden kırmızıysa (beklenen olay, alan ya da dosya yok) iş bitti: dur. Yalnız test kendi hatasıyla çöküyorsa (sözdizimi, import, kurulum) düzelt."
    - Son deneme de başarısızsa bugünkü gibi dosya silinir ve ağaç temizlenir.
  - `mdk-senaryo.mjs:55-66` `senaryoIstemi` ve `kapsam`:
    - İstem iki kural daha söyler: vakalar senaryo numarası sırasıyla yazılır; her assert ya da `throw` mesajı `Senaryo N:` ile başlar.
    - Saf `siraDenetle(metin)` eklenir: `// Senaryo N` yorumlarının dosyadaki sırası artan değilse ya da bir N için `Senaryo N:` ile başlayan hiçbir dize yoksa `{ sorun: '...' }` döner. `kapiUret` senaryo zorunluyken bunu `kapi_senaryo` nedeniyle uygular.
  - Kapı: `node test/kapi-devam.test.mjs`. Kabul senaryolarının hepsi denetlenir. Kalıp `test/kapi-senaryo` testindekiyle aynıdır: geçici depo (`./yardim.mjs` içinden `depo`, `commit`, `git`), `kapiUret`'e sahte `calistir` verilir (model süreci yok), istemler ve metrikler dizilerde toplanır.

- [x] 362. Kod denemesi: süre dolunca kapıyı koş, her denemenin yamasını sakla
  - Kabul: Verilen kapıyı geçen kodu yazıp süresi dolan sahte opencode, olunca `mdk-adim.mjs` koşar, beklenen kapı yine koşulur, regresyona ilerlenir ve adım çıkış 0 ile geçer; Verilen kapıyı geçemeyen kod yazıp süresi dolan sahte opencode, olunca deneme biter, beklenen neden `sure` olarak kalır ve ipucu kapı çıktısındaki başarısız iddiayı taşır; Verilen iki başarısız deneme, olunca adım biter, beklenen ana kopyada `.mdk-log/deneme/` altında her deneme için o denemenin `git diff`'ini içeren bir yama dosyası vardır; Verilen değişiklik yapmadan başarısız olan deneme, olunca deneme biter, beklenen boş yama yazılmaz
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:336-480` deneme döngüsü:
    - `r.neden === 'sure'` iken kurcalama denetimi ve `KAPILAR` yine koşulur. Hepsi geçerse `neden` boşaltılır ve akış regresyon ile standart denetimine devam eder; biri kırmızıysa `neden = 'sure'` kalır, ipucu "süre doldu" ile birlikte `yapilandirilmisTani` çıktısını taşır.
    - Başarısız denemede `sifirla()`'dan hemen önce `git add -A` sonrası `git diff --cached --binary <CP>` boş değilse ana kopyanın `.mdk-log/deneme/<N>-<deneme sırası>-<model adı, / yerine _>.patch` dosyasına yazılır. Ana kopya yolu worktree'de koşarken de ana kopyayı göstermelidir (`ANA_KOK`).
    - Saf yardımcı `yamaYolu(anaKok, n, sira, model)` aynı dosyada ya da `mdk-ortak.mjs`'te tanımlanır.
  - Kapı: `node test/deneme-yama.test.mjs`. Kabul senaryolarının hepsi denetlenir. Kalıp `test/kosturucu-motor` testindeki gibidir: geçici depo, `STUB_DIR` ve sahte `opencode.mjs` ile `mdk-adim.mjs` alt süreç olarak koşulur (`./yardim.mjs` `kos`), `SURE` ve `POLL` küçük verilir; sahte model hemen bir JSON satırı basar (yoksa `ILK` sınırı `yanit_yok` verir), dosyayı yazar ve süreyi aşmak için uyur; `SURE` `POLL`'un birkaç katı verilir.

- [x] 363. Kod denemesi: en iyi noktadan devam (ilerleme ölçüsü, model geçişi dahil)
  - Bağlı: 362
  - Kabul: Verilen üç etiketli vakası olan bir kapı ve ilk denemede ilk iki vakayı geçirip üçüncüde kırmızı kalan sahte model, olunca ikinci deneme başlar, beklenen çalışma kopyasında ilk denemenin değişiklikleri vardır ve istem kalınan senaryo numarasını ve önceki işin üzerinden devam edilmesini söyler; Verilen ilerleme sağlamayan (ilk vakada kırmızı) ikinci deneme ve ardından başka bir modelin üçüncü denemesi, olunca üçüncü deneme başlar, beklenen çalışma kopyası ilk denemenin (en iyi) hâlindedir; Verilen kapı dosyasını değiştiren bir deneme, olunca sonraki deneme başlar, beklenen o denemenin değişikliği çalışma kopyasında yoktur; Verilen kapıyı geçip regresyonu bozan bir deneme, olunca sonraki deneme başlar, beklenen çalışma kopyası o denemenin hâlindedir; Verilen yorum etiketleri dosyada 1, 3, 2 sırasıyla duran bir kapı metni ve saf `ilerlemeOlcusu(cikti, kapiMetni)`, olunca 3 numaralı senaryo etiketli hata çıktısı, etiketsiz ama kapı dosyasının üçüncü vakasının satırını gösteren yığın izi ve boş çıktı verilir, beklenen sırasıyla 1, 2 ve null döner
  - Kabul onayı: evet
  - Ne:
    - Yeni `mdk-deneme.mjs` (~80 satır):
      - `ilerlemeOlcusu(cikti, kapiMetni)`: başarısız vakanın kapı dosyasındaki sırası (kaç vaka geçti). Önce çıktıdaki `Senaryo N:` etiketine bakar. Yoksa yığın izindeki kapı dosyası satır numarasından geriye doğru en yakın `// Senaryo N` yorumunu bulur. N, dosyadaki yorum sırasına çevrilir. Bulunamazsa null döner. Kapı geçtiyse çağıran `Infinity` kullanır.
      - `enIyiDurum()` nesnesi: `{ olcu, yama }`; `guncelle({ olcu, yama, kurcalama })` yalnız kurcalama yoksa ve `olcu` en iyi ölçüyü aşıyorsa yamayı en iyi yapar (kapı geçtiyse ölçü `Infinity`; ölçü null ise en iyi olmaz; ölçü `ilerlemeOlcusu` ile alınır).
      - `yamaUygula(kok, yama)`: `git apply --index --binary` ile uygular, başarısızsa false döner (o zaman temiz başlanır).
    - `mdk-adim.mjs:129-137` ve `336-480`:
      - İlk denemeden önce kapı CP'de bir kez koşulup başlangıç ölçüsü alınır.
      - Her başarısız denemeden sonra ölçü kapı çıktısından alınır (`neden` kapı geçmiş ama regresyon ya da standart kırmızıysa `Infinity`), `guncelle` çağrılır, `sifirla()` sonrası en iyi yama varsa `yamaUygula` ile çalışma kopyasına geri konur.
      - En iyi yama uygulandıysa ipucuna "Çalışma kopyasında önceki denemenin işi duruyor; onun üzerinden devam et, Senaryo N'den başla." eklenir.
      - Model ve eskale geçişinde en iyi durum sıfırlanmaz.
  - Kapı: `node test/deneme-devam.test.mjs`. Kabul senaryolarının hepsi denetlenir. Saf işlevler doğrudan içe aktarılır (`ilerlemeOlcusu` için etiketli, etiketsiz-yığın izli ve boş çıktı). Koşu senaryoları `test/kosturucu-motor` testindeki kalıpla sahte `opencode.mjs` ve `STUB_DIR` ile kurulur; sahte model hangi denemede olduğunu çalışma kopyasındaki dosyalardan ve istem metninden anlar.

## Epic 90 — Son başarısız denemeden sonra ağaç temiz
- Durum: tasarim

## Epic 91 — Epic iptal penceresi kapanmıyor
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
