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

## Epic 75 — Ana yürütücü Antigravity olamasnda sağlayacağız
- Durum: analiz

## Epic 76 — eski paneli hatırlayalım. Ben yeni bir epic başlatıyorum. önce terminal…
- Durum: gelistirme
- Etki: etki/epic-76-cekmece.html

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
- Durum: gelistirme

- [x] 352. Epic ekranı düzeltmeleri: plan onay düğmesi bağlanır, çekmece tutamağı ve daraltma, tek tartışma özeti, belge içi Büyüt
  - Kabul: Verilen `/api/epic` yanıtında `gonderilen.yapi` var, olunca `ekraniKur` ile Epic açılır, beklenen `#sag` içinde `data-plan-onay` düğmesi olur.
  - Kabul: Verilen epic kipi, olunca `data-cekmece="daralt"` tıklanır, beklenen düğme metni "Aç" ve `aria-expanded="false"` olur. İkinci tıklamada "Daralt" ve `aria-expanded="true"` olur.
  - Kabul: Verilen tartışmalı Epic, olunca ekran çizilir, beklenen `#sag` içinde "Tartışma özeti" metni tam bir kez geçer. `epicKararHtml(epik, tartisma)` varsayılan çağrıda özeti yine çizer. Bu, uygulama-epic-karar testinin uyumluluğu için korunur.
  - Kabul: Verilen belgede `section[data-bolum="etki"]` içindeki `data-etki` düğmesi, olunca tıklanır, beklenen `.belge-kroki` `buyuk` sınıfını alır ve `#orta` içeriği değişmez. Karar kutusundaki `data-etki` düğmesi bugünkü gibi davranmaya devam eder.
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/ekran.mjs:282`: `plan` nesnesine `gonderilen: epicDetay?.gonderilen ?? null` eklenir.
    - `ekran.mjs:280`: `epicKararHtml` çağrısına `{ ozet: false }` geçilir.
    - `ekran.mjs:63`: daralt düğmesine `aria-expanded="true"` eklenir.
    - `ekran.mjs` `cekmeceDaralt` (~125-133): düğme metni ve `aria-expanded` güncellenir; açılışta `cekmeceSinifUygula` da aynı etiketi yazar.
    - `ekran.mjs:422-428`: `hedef.closest('.belge-bolum')` doluysa en yakın `.belge-kroki` için `buyuk` sınıfı açılıp kapanır, sonra çıkılır.
    - `uygulama/ekran/epic.mjs:110-130`: `epicKararHtml(epik, tartisma, { ozet = true } = {})`; `ozet` false ise özet çizilmez.
    - `uygulama/ekran/stil.css:106-115`:
      - `.cekmece-tutamak { position:absolute; left:0; top:0; bottom:0; width:6px; height:auto; cursor:ew-resize; z-index:3 }`
      - `.cekmece-kapali #orta .is-katla, .cekmece-kapali #terminal-kap, .cekmece-kapali .cekmece-tutamak { display:none }`
      - `.cekmece-kapali .cekmece-baslik { writing-mode: vertical-rl; flex-direction: column; padding: 8px 4px; border-bottom: 0 }` (başlık metni görünür kalır)
      - `.belge-kroki.buyuk { grid-template-columns: 1fr } .belge-kroki.buyuk iframe { height: 70vh }`
  - Kapı: `node test/uygulama-epic-duzelt.test.mjs`. uygulama-ekran testindeki `sahte()` kalıbıyla `ekraniKur` kurulur ve sahte `api` `/api/epic` için `gonderilen.yapi` (1 story) ve 1 turlu `tartisma.cozum` döndürür. Şunlar denetlenir:
    - `#sag.innerHTML` içinde `data-plan-onay` var.
    - "Tartışma özeti" tam bir kez geçiyor.
    - Daralt tıklamasıyla düğme metni ve `aria-expanded` Aç/false ↔ Daralt/true arasında geçiyor.
    - Belge içi `data-etki` tıklamasından sonra `#orta.innerHTML` değişmiyor ve `.belge-kroki` `classList`'inde `buyuk` var.
    - `epicKararHtml(epik, tartisma)` özeti içeriyor, `epicKararHtml(epik, tartisma, {ozet:false})` içermiyor.
  - İncele: evet

- [x] 353. Motor komutu: `mdk-epic.mjs etki <no> <yol>` Epic'e etki krokisini bağlar
  - Kabul: Verilen PLAN.md'de Epic 5 ve diskte `etki/k.html` var, olunca `node mdk-epic.mjs etki 5 etki/k.html` çalışır, beklenen çıkış 0 olur, Epic 5 bloğunda `- Etki: etki/k.html` satırı bulunur ve `.mdk/olaylar.jsonl`'a `etki_eklendi` olayı eklenir.
  - Kabul: Verilen yol `etki/` altında `.html` değil (ör. `../x.html`, `etki/k.txt`) ya da dosya yok, olunca komut çalışır, beklenen çıkış 0'dan farklı olur ve PLAN.md değişmez.
  - Kabul onayı: evet
  - Ne: `mdk-epic.mjs:402-422` içindeki `figma` dalının kopyası olarak `etki` dalı yazılır. Doğrulama: `^etki/[^/]+\.html$` ve `existsSync`. Ardından `setField(plan, no, 'Etki', yol)` ve `olayYaz(no, 'etki', olay, yeni)` çağrılır. Kullanım metnine eklenir. `mdk-fsm.mjs:35` yanına `etki_eklendi: null` eklenir.
  - Kapı: `node test/mdk-epic-etki.test.mjs`. `test/yardim.mjs` kalıbıyla geçici bir git deposu kurulur (PLAN.md'de `## Epic 5 — X` / `- Durum: analiz`, `etki/k.html`, `motor ilklendir`). Komut alt süreçle koşulur ve şunlar denetlenir: geçerli yolda PLAN.md'deki satır ve olay türü; `../x.html`, `etki/k.txt` ve olmayan dosyada çıkış ≠ 0 ve PLAN.md'nin değişmemesi.

- [ ] 354. İşçi worktree'si dalın kapı commit'ini korur: kodcu devri kapıyı bulur
  - Bağlı: 352, 353
  - Kabul: Verilen `mdk/<no>` dalında `HEAD`'den sonra "adım <no> kapısı:" ile başlayan bir commit var ve ana kopyada kapı dosyası yok, olunca `mdk-isci` aynı story için worktree açar, beklenen kapı dosyası yeni worktree'de bulunur. Ana kopyada dosya zaten varsa hiçbir şey taşınmaz.
  - Kabul onayı: evet
  - Ne: `mdk-isci.mjs:183-188`. `worktree add -B`'den önce `git log HEAD..<dal> --format=%H --grep "^adım <no> kapısı:"` ile commit bulunur (dal yoksa atlanır). Worktree açıldıktan sonra `git -C <wt> cherry-pick <sha>` uygulanır. Başarısız olursa uyarı basılır ve worktree temiz bırakılır (`cherry-pick --abort`); koşu kapıyı yeniden üretir.
  - Kapı: `node test/mdk-isci-kapi-koru.test.mjs`. Geçici bir depoda `mdk/7` dalına "adım 7 kapısı: test/k7.test.mjs" commit'i atılır, ana dal geride kalır. `mdk-isci.mjs`'in dışa aktarılan worktree hazırlama işlevi çağrılır; dışa aktarım yoksa `MDK_ISCI_YALNIZ_HAZIRLA=1` ortam bayrağıyla yalnız hazırlayıp çıkacak şekilde alt süreçle koşulur. Şunlar denetlenir: worktree'de `test/k7.test.mjs` var; ana kopyada dosya varken kopyalama yapılmıyor.

## Epic 78 — pano ekranına MDK amblemi koy
- Durum: analiz

## Epic 79 — Epic ekranı kararları uçtan uca ve Epic iptali
- Durum: analiz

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
