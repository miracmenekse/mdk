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
## Epic 55 — Depo / kod haritası desteği
- Durum: gelistirme
- Ana: antigravity

- [x] 226. Sıfır bağımlılıklı yerel depo / kod haritası (`depoHaritasi`) ve istem bağlamı entegrasyonu
  - Kabul: Dış bağımlılık kullanmadan projenin kaynak dosyalarındaki dışa aktarılan semboller (satır numaralarıyla) ve yerel bağımlılıklar çıkarılır; adımda adı geçen dosyalar en üstte önceliklendirilerek bütçe sınırına uygun kod haritası üretilir ve `MDK_HARITA=1` ya da `- Harita: evet` / `Harita: evet` ile istem bağlamına eklenir
  - Ne: (a) `mdk-ortak.mjs`: `depoHaritasi({ kok, sorgu, adimBlok, butce })` işlevini dışa aktarma. (b) `mdk-adim.mjs`: `HARITA_IPUCU` hesaplaması ve istem bağlamına eklenmesi.
  - Kapı: `node test/depo-haritasi.test.mjs`

## Epic 56 — Bağlam diyeti: PLAN arşivi, katman kontrolü, token ölçümü
- Durum: gelistirme

- [x] 227. Bitmiş Epic'lerin `PLAN-gecmis.md`'ye taşınması (`mdk-arsiv.mjs`)
  - Kabul: Bitmiş Epic'ler tek komutla arşiv dosyasına taşınır, böylece plan dosyası küçülür; son iki Epic, açık Epic'ler ve adımsız Epic'ler yerinde kalır; komut ikinci kez koşunca hiçbir şey değiştirmez; arşiv yalnız sonuna eklenerek büyür
  - Ne: yeni `mdk-arsiv.mjs` (~80 satır, bağımlılık yok). (a) `export const ARSIV = 'PLAN-gecmis.md'`. (b) `export function arsivle(metin, { tut = 2 } = {})` → `{ kalan, tasinan, adlar }`: metni `## ` ile başlayan satırlarda bölümlere ayır (ilk `## `'ten önceki baş kısım hep kalır). Epic bölümü = başlığı `/^## (Epic|Faz) /`. Taşınır = Epic bölümü + en az bir `- [x] N.` satırı + hiç `- [ ] N.` satırı yok + adım içeren Epic bölümleri arasında sondan `tut` tanesinden biri değil (tut sayımı yalnız adım içeren Epic bölümleri üzerinden; açık olanlar da sayılır). `adlar` taşınan bölümlerin başlık satırları, `tasinan` bölüm metinleri, ikisi de sırayla; `kalan` kalan bölümlerin özgün sırayla birleşimi. (c) `export function tumPlanMetni(kok)`: `PLAN.md` metni; `PLAN-gecmis.md` varsa ilk `# ` satırı atılarak `\n` ile sonuna eklenir; arşiv yoksa yalnız PLAN.md. (d) Komut satırı (`import.meta.url` ana modülse): `node mdk-arsiv.mjs [kök=.] [--tut N]`; PLAN.md yoksa `PLAN.md yok` + çıkış 4; taşınacak yoksa `taşınacak Epic yok` + çıkış 0; varsa PLAN.md'ye `kalan` yazılır, arşiv yoksa `# PLAN arşivi (mdk-arsiv.mjs; bitmiş Epic'ler)\n` başlığıyla oluşturulur, bölümler sonuna eklenir, `taşındı: <n> Epic` basılır. Commit etmez.
  - Kapı: `node test/mdk-arsiv.test.mjs`

- [x] 228. Arşivdeki Epic'lerin numaralamada ve panelde görünmeye devam etmesi
  - Kabul: Arşive taşınan Epic'ler panelde eskisi gibi görünür; yeni Epic numarası arşivdekilerden de büyük olur; arşiv yoksa her şey eskisi gibi çalışır
  - Ne: (a) `mdk-epic.mjs:100-111` (`ac`): en büyük Epic numarası `parse(tumPlanMetni('.'))` üzerinden hesaplanır; PLAN.md'ye yazma eskisi gibi yalnız `plan` metniyle (arşiv PLAN.md'ye karışmaz). (b) `panel/durum.mjs:19-26`: `sonuc.plan = parse(tumPlanMetni(dir))`; `planMetni` (Görev satırları, profiller) yalnız PLAN.md olarak kalır. `tumPlanMetni` `./mdk-arsiv.mjs`'den import edilir. Panel görünümü değişmez (panel donduruldu, yeni özellik yok).
  - Kapı: `node test/plan-arsiv-okur.test.mjs`

- [x] 229. Katman kontrolü: hazır çözüm aranmadan Epic geliştirmeye geçemez
  - Kabul: Bir Epic'in iş dosyasında "Hazır çözüm" bölümü (ne arandı, ne bulundu, neden yetmedi) dolu değilse Epic geliştirmeye geçirilemez ve neden açıkça yazılır; kural planlayıcı hangi YZ olursa olsun aynı işler
  - Ne: (a) `mdk-epic.mjs:183-192` (`gelistir`): `epic/<no>/is.md` okunur; `/^#{2,3}\s+hazır çözüm\s*$/im` başlığından sonraki ilk `#` başlığına (ya da dosya sonuna) kadar boşluk dışı bir karakter yoksa ya da dosya yoksa stderr'e `epic/<no>/is.md içinde dolu bir "## Hazır çözüm" bölümü yok: ne arandı, ne bulundu, neden yetmedi yaz` + çıkış 1 (PLAN ve git değişmez). Büyük/küçük harf duyarsız (`İ`/`ı` için `toLocaleLowerCase('tr')` ile karşılaştır). (b) `esit/planlayici.md` "Akış" bölümüne bir madde: yeni Epic'in iş dosyasına `## Hazır çözüm` bölümü yazılır (ne arandı, ne bulundu, neden yetmedi); `mdk_epic gelistir` bu bölüm doluysa geçer.
  - Kapı: `node test/katman-kontrol.test.mjs`

- [x] 230. Yürütücü token ölçümü (`mdk-olc.mjs`)
  - Kabul: Tek komut, son koşuların story başına tur sayısını, ilk istem büyüklüğünü, toplam token'ı ve plan dosyasını okuyup okumadığını gösterir; alttaki özet satırı önce/sonra karşılaştırması için kullanılır
  - Ne: yeni `mdk-olc.mjs` (~60 satır). (a) `export function olc(metin)`: JSON satırları (bozuk satır atlanır); `type==='step_finish'` her biri bir tur; tur girdisi = `tokens.input + cache.read + cache.write`; `ilkGirdi` ilk turun girdisi (tur yoksa null); `toplam` = tüm turların girdi + `tokens.output` toplamı; `type==='tool_use'` için `araclar[part.tool]++`, `JSON.stringify(part.state.input)` `PLAN.md` içeriyorsa `planOkuma++`. (b) `export function medyan(dizi)`: sıralı dizinin `[uzunluk>>1]` öğesi, boşsa null. (c) Komut: `node mdk-olc.mjs [kök=.] [--son N]`: `<kök>/.mdk-log/adim*.jsonl` içinden `step_finish` içerenler; `--son N` dosya adındaki `-` sonrası sayıya göre en yeni N; her dosya için `<ad> tur T · ilk girdi I · toplam X · PLAN P` satırı, sonda `medyan: tur T · ilk girdi I · toplam X · PLAN okuyan %P (n=K)` (P = PLAN okuyan dosya oranı, yuvarlanmış). Kayıt yoksa `ölçülecek kayıt yok` + çıkış 0.
  - Kapı: `node test/mdk-olc.test.mjs`

## Epic 57 — Senaryo kapısı: onaylı senaryodan kapı
- Durum: gelistirme

- [x] 231. Senaryo ayrıştırma ve kapı kapsama denetimi (`mdk-senaryo.mjs`)
  - Kabul: Verilen bir story'nin kabul satırı, olunca senaryolar okunur, beklenen her ";" parçası numaralı bir senaryo olur; Verilen kapı test dosyaları, olunca kapsama denetlenir, beklenen hangi senaryonun test vakası olmadığı ve hangi numaranın senaryo dışı olduğu söylenir; Verilen senaryolar, olunca kapı istemi hazırlanır, beklenen numaralı liste ve etiket kuralı istemde yer alır
  - Ne: (a) `mdk-adim-kapi.mjs:31-36`: `export function kapiDosyalari(kapilar)` (aynı regex, `kapi/derle.sh` hariç, tekil ve sıralı); `eksikKapilar` bunu kullanır (davranış aynı). (b) yeni `mdk-senaryo.mjs` (~70 satır): `senaryolar(blok)` (bloktaki her `- Kabul:` satırının `;` parçaları, kırpılmış, boşlar atılır, sırayla); `kapsam(sayi, metin)` → `{ eksik, fazla }` (`/Senaryo\s+(\d+)\b/g` etiketleri; eksik = 1..sayi'den etiketi olmayanlar, fazla = sayi'den büyük etiketler; ikisi de artan, tekil); `kapsamDenetle(blok, kok='.')` → `{ gerekli, sayi, eksik, fazla }` (gerekli = sayi>0; kapı dosyaları `kapiDosyalari`'ndan, diskte olanların metni birleştirilir; gerekli değilse eksik/fazla boş); `senaryoIstemi(blok)` (senaryo yoksa ''; varsa `Senaryo N: <metin>` satırları + "her test vakasının üstüne `// Senaryo N` yorumu koy; her senaryo en az bir vaka; listede olmayan numara kullanma; vaka yalnız o senaryonun beklenenini sınar"); `bicimUyarilari(blok)` (`toLocaleLowerCase('tr')` ile "olunca" ya da "beklenen" içermeyen senaryoların numaraları).
  - Kapı: `node test/mdk-senaryo.test.mjs`

- [x] 232. Zorunlu kabul onayında onaysız ya da senaryoyu kapsamayan kapıyla story koşmaz
  - Kabul: Verilen plan başında kabul onayı zorunlu ve story onaysız, olunca kodcu ile koşulur, beklenen model çağrılmadan onay beklediği söylenir; Verilen onaylı story ama kapı bir senaryoyu kapsamıyor ya da senaryo dışı numara içeriyor, olunca kodcu ya da opencode koşturucusu ile koşulur, beklenen model çağrılmadan eksik senaryo numaralarıyla durur; Verilen onaylı ve tam kapsayan kapı, olunca koşulur, beklenen story her zamanki gibi geçer; Verilen zorunluluk yok, olunca koşulur, beklenen eski davranış
  - Ne: (a) `mdk-senaryo.mjs`: `export function senaryoKapisi({ plan, blok, n, kok='.' })` → `null` ya da `{ kod, ileti }`: plan başı (ilk `## `'ten önce) `/^Kabul onayı:\s*zorunlu\b/m` değilse null; blokta `- Kabul onayı: evet` yoksa `{kod:5, ileti:"adım N kabul ölçütleri onay bekliyor (panelde story kartından onayla)"}`; `kapsamDenetle` gerekli ve eksik/fazla varsa `{kod:4, ileti:"adım N: kapı senaryoları kapsamıyor (eksik: 2; senaryo dışı: 3)"}`. Kapı dosyası diskte yoksa (henüz üretilmemiş) yalnız onay denetlenir. (b) `mdk-rol.mjs:84-92` (kodcu): kapılar okunduktan sonra, model çağrısından önce `senaryoKapisi`; sonuç varsa `yaz(ileti)` + `cik(kod)`. (c) `mdk-adim.mjs:120-123`: mevcut kabul onayı denetimi `senaryoKapisi` çağrısıyla değiştirilir (aynı ileti, aynı çıkış 5; ek olarak kapsama çıkış 4). (d) `mdk-adim.mjs:11` `MODULLER` listesine `mdk-senaryo.mjs` eklenir (donmuş kopya `.mdk-log/donmus/` onu da içermeli; yoksa `mdk-adim-kapi.mjs` içe aktaramaz).
  - Kapı: `node test/senaryo-zorla.test.mjs`

- [x] 233. Kapı üretiminde senaryolar istemde; kapsamayan kapı reddedilir
  - Kabul: Verilen zorunlu kabul onayı, olunca model kapı yazar, beklenen istemde numaralı senaryolar bulunur; Verilen modelin kapısı bir senaryoyu kapsamıyor, olunca denetlenir, beklenen kapı reddedilir ve neden "kapi_senaryo" kaydedilir; Verilen zorunluluk yok, olunca kapı üretilir, beklenen eski davranış
  - Ne: (a) `mdk-adim-kapi.mjs:61-104` (`kapiUret`): `ctx.senaryoZorunlu` doğruysa kapı istemine (`Adım (...)` satırından önce) `senaryoIstemi(blok)` eklenir; sözdizimi denetiminden sonra ve kırmızılık denetiminden önce `kapsamDenetle(blok)` eksik/fazla verirse `kneden = 'kapi_senaryo'`. `senaryoIstemi`, `kapsamDenetle` `./mdk-senaryo.mjs`'den import edilir. (b) `mdk-adim.mjs:250-252`: `kapiUret` çağrısına `senaryoZorunlu: /^Kabul onayı:\s*zorunlu\b/m.test(plan.split(/^##\s/m)[0] || '')` eklenir.
  - Kapı: `node test/kapi-senaryo.test.mjs`

## Epic 58 — Maliyet politikası: abonelik modelleri, sabit model, kota saati
- Durum: gelistirme

- [x] 234. Story başına sabit model: tek model en çok 2 deneme, sonra güçlü model, sonra kodcu
  - Kabul: Verilen plan başında "Model politikası: sabit" ve üç kod modeli, olunca ilk model iki denemede de kapıyı geçemez, beklenen diğer kod modelleri hiç denenmez ve güçlü (eskale) listesinin yalnız ilk modeli bir kez dener; Verilen güçlü model de geçemez, olunca koşu biter, beklenen iş kodcuya devredilir (çıkış 2); Verilen ilk model ikinci denemede geçer, olunca koşu biter, beklenen story her zamanki gibi işaretlenir; Verilen politika satırı yok, olunca koşulur, beklenen eski davranış (tüm modeller sırayla)
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs` model döngüsü (yaklaşık `:90-100` model listesi ve `:420-447` eskale): plan başında `/^Model politikası:\s*sabit\b/m` varsa `MODELLER` yalnız ilk öğeye indirilir; deneme sayısı `DENEME` (varsayılan 2) aynı kalır; eskale aşamasında yalnız ilk eskale modeli, 1 deneme. Politika yoksa hiçbir şey değişmez.
  - Kapı: `node test/sabit-model.test.mjs`

- [x] 235. Kota iletileri: Go aylık kotası ve kotanın yenilenme saati
  - Kabul: Verilen Go kota hatası ("go usage limit"), olunca kullanıcıya ileti üretilir, beklenen "aylık Go kotası doldu, abonelik modellerine (Claude/Antigravity) geç" denir; Verilen ücretsiz günlük kota hatası, olunca ileti üretilir, beklenen eski ileti aynen kalır; Verilen hata metninde "resets at 3pm" ya da "try again in 45 minutes" gibi bir saat bilgisi, olunca ileti üretilir, beklenen iletiye kotanın ne zaman yenileneceği eklenir; Verilen saat bilgisi olmayan hata, olunca ileti üretilir, beklenen saat eklenmez
  - Kabul onayı: evet
  - Ne: `mdk-hata.mjs`: yeni `export function yenilenme(metin, simdi=new Date())` → `{ saat: 'SS:DD' } | null` (`resets at <saat>(am|pm)?`, `try again in <n> (minutes|hours)`, `reset in <n>h`); `iletiBul(durum, neden, metin?, simdi?)`: `neden === 'kota'` ve `metin` Go kalıbıysa yeni Go iletisi/önerisi döner (sınıf adı `kota` kalır; koşturucu ve panel ona bakıyor); kota iletilerinde `yenilenme(metin, simdi)` saat verirse iletiye ` (yenilenme: SS:DD)` eklenir (kopya nesne; `ILETILER` değişmez). Üçüncü argümansız çağrılar eskisi gibi. `mdk-adim.mjs:443` çağrısına sağlayıcı hata metni üçüncü argüman olarak geçer.
  - Kapı: `node test/kota-ileti.test.mjs`

## Epic 59 — Orca adaptörü (mdk-orca.mjs)
- Durum: gelistirme

- [x] 236. Orca temel işlemleri: hazır mı, worktree aç, işçi başlat, bitişi bekle (`mdk-orca.mjs`)
  - Kabul: Verilen Orca çalışmıyor, olunca story Orca ile koşulmak istenir, beklenen "Orca açık değil, `orca serve` ile başlat" denir ve hiçbir şey değişmez; Verilen Orca hazır, olunca worktree açılır, beklenen depo bir kez kaydedilir ve worktree yolu ile dalı döner; Verilen worktree ve model, olunca işçi başlatılır, beklenen model iletilir ve effort hiç verilmez; Verilen işçi bitti mesajı, olunca beklenir, beklenen sonuç ve değişen dosyalar okunur; Verilen süre dolar, olunca beklenir, beklenen "işçi bitmedi" döner
  - Kabul onayı: evet
  - Ne: yeni `mdk-orca.mjs` (~120 satır). Orca komutu her çağrıda `process.env.MDK_ORCA || 'orca'` okunur (`.mjs` ise node ile; sahte: `test/orca-sahte.mjs`); her çağrı `--json`, çıktı JSON ayrıştırılır, `ok:false` → hata nesnesi. Dışa aktarılanlar (async olabilir): `orcaHazir()` (`status --json` → `result.runtime.reachable`); `worktreeAc({ depo, ad })` (`repo add --path`, `repo_already` benzeri hata yok sayılır; `worktree create --name --repo path:<depo> --setup skip --no-parent` → `{ yol, dal }`); `isciBaslat({ yol, ajan, model, spec })` (spec geçici dosyaya yazılır: `orchestration worker-start --spec-file <dosya> --worktree path:<yol> --agent --model`; `--effort` asla) → `{ dispatchId, runId }`; `bitisiBekle({ runId, zamanMs })` (`orchestration check --run --wait --types worker_done --timeout-ms`; `worker_done` → `{ bitti:true, sonuc: payload.outcome, dosyalar: payload.filesModified }`, yoksa ya da `ok:false` (zaman aşımı) ise `{ bitti:false }`, fırlatmaz). Komut satırı `node mdk-orca.mjs hazir`: hazırsa 0, değilse "Orca açık değil; `orca serve` ile başlat" + çıkış 4.
  - Kapı: `node test/mdk-orca.test.mjs`

- [x] 237. Story'yi Orca'da koşturmak: `node mdk-orca.mjs kos <no>`
  - Kabul: Verilen onaylı ve kapısı senaryoları kapsayan story, olunca Orca işçisi işi yapar, beklenen kapı işçinin worktree'sinde koşar, yeşilse değişiklik ana dala alınır, story işaretlenir ve commit atılır; Verilen işçinin bıraktığı kapı kırmızı, olunca denetlenir, beklenen ana dal değişmez, worktree incelemeye bırakılır ve kapı çıktısı gösterilir; Verilen işçi test ya da plan dosyasına dokunmuş, olunca denetlenir, beklenen kurcalama denir ve ana dal değişmez; Verilen onaysız story, olunca koşulmak istenir, beklenen Orca hiç çağrılmaz
  - Kabul onayı: evet
  - Ne: `mdk-orca.mjs` komut satırı `kos <no> [plan=PLAN.md]`: `mdk-rol.mjs` kodcu akışının aynısı (kirli ağaç → 4; `senaryoKapisi` → 5/4; bunlarda Orca hiç çağrılmaz; istem = `yurutucu-kurallar.md` + blok), sonra `orcaHazir` (değilse "Orca açık değil" → 4), `worktreeAc` (ad `mdk-<no>-<zaman>`, ana dalın HEAD'inden), `isciBaslat` (ajan `opencode`, model `Görev kod`'un ilk modeli), `bitisiBekle` (`SURE` sn, varsayılan 1800). Bitince worktree'de: `test/`, `kapi/`, `*.test.*`, `PLAN.md` değişmişse kurcalama → 1; kapılar `kabukKos(k, { cwd: yol })`; yeşilse worktree dalındaki commit'ler ana dala `git merge --squash` + PLAN `- [x]` + commit `adım N: <başlık> (orca/<model>)`; kırmızıysa 1, kapı çıktısı ve worktree yolu yazılır, worktree silinmez. İşçi commit etmediyse worktree'deki değişiklik önce orada commit edilir.
  - Kapı: `node test/mdk-orca-kos.test.mjs`

- [x] 238. Orca koşusunun ölçülmesi ve MCP'den çağrılması
  - Kabul: Verilen Orca ile biten ya da kalan story, olunca koşu biter, beklenen ölçüm kaydına yürütücü "orca", model, süre ve sonuç yazılır; Verilen planlayıcı MCP üzerinden, olunca story'yi Orca ile koşturmak ister, beklenen bunun için bir araç vardır ve aynı komutu çağırır
  - Kabul onayı: evet
  - Ne: (a) `mdk-orca.mjs` `kos` sonunda `mdk-kayit.mjs` ile kayıt (`--yurutucu orca --model <m> --gecti … --sure …`). (b) `mdk-mcp.mjs` `ARAC`'a `mdk_orca_kos` (`no`, `arka` varsayılan true; `mdk_adim_kos` ile aynı kalıp, `mdk-orca.mjs kos <no>`).
  - Kapı: `node test/mdk-orca-olcum.test.mjs`

## Epic 60 — Maliyet defteri
- Durum: gelistirme
- Etki: etki/maliyet-defteri.html

- [x] 239. Kayıtlara token, maliyet, oturum ve süre (kodcu claude koşusu)
  - Kabul: Verilen kodcu claude ile story koşar, olunca kayıt yazılır, beklenen kayıtta token, oturum kimliği, süre ve API eşdeğeri maliyet bulunur; Verilen claude çıktısında sonuç satırı yok ya da bozuk, olunca kayıt yazılır, beklenen token boş kalır ve koşu bozulmaz; Verilen yeni seçenekler verilmeden eski biçimde kayıt, olunca yazılır, beklenen kayıt eskisiyle aynı alanları taşır
  - Kabul onayı: evet
  - Ne: (a) `mdk-kayit.mjs`: isteğe bağlı yeni seçenekler `--maliyet <n>` → `maliyet` (yoksa 0), `--api-esdeger <n>` → `api_esdeger`, `--oturum <id>` → `oturum`, `--baslangic <ms>` → `baslangic`; verilmeyen yeni alan kayda hiç yazılmaz (eski kayıt biçimi aynen kalır). (b) `mdk-rol.mjs:26` claude komutu: `-p --output-format stream-json --verbose` (düz `json` ilk çıktıya kadar susar, `ILK` süresine takılır). Koşudan önce `t0 = Date.now()`. Koşu bitince log dosyasındaki son `{"type":"result"…}` satırı ayrıştırılır: token = `usage.input_tokens + output_tokens + cache_creation_input_tokens + cache_read_input_tokens`, `total_cost_usd` → `--api-esdeger`, `session_id` → `--oturum`; ayrıca `--sure` (sn) ve `--baslangic t0`. Sonuç satırı yoksa/ayrışmazsa bu seçenekler geçilmez. `kayit()` imzası ek bir `ek` nesnesi alır; agy yolu değişmez.
  - Kapı: `node test/maliyet-kayit.test.mjs`

- [x] 240. Orca işçisinin token'ı opencode veritabanından
  - Kabul: Verilen Orca işçisi bir worktree'de çalıştı, olunca koşu biter, beklenen kayda o worktree'nin token'ı, maliyeti ve oturum kimliği yazılır; Verilen veritabanı yok ya da worktree'ye ait oturum yok, olunca koşu biter, beklenen kayıt token'sız yazılır ve koşu bozulmaz; Verilen başka bir worktree'nin oturumu da veritabanında, olunca okunur, beklenen yalnız bu worktree'ninki sayılır
  - Kabul onayı: evet
  - Ne: (a) yeni `mdk-tuketim.mjs`: `export function opencodeOturumu(dbYolu, dizin)` → `{ token, giris, cikis, akil, cacheOkuma, cacheYazma, maliyet, oturumlar: [id] } | null`. `node:sqlite` `DatabaseSync(dbYolu, { readOnly: true })`; dosya yoksa ya da `session` tablosu yoksa null; `session.directory === dizin` olan oturumlar ve bunların `parent_id` ile bağlı alt oturumları; sütunlar `tokens_input, tokens_output, tokens_reasoning, tokens_cache_read, tokens_cache_write, cost`; token = beşinin toplamı; hiç oturum yoksa null; hata fırlatmaz. Varsayılan db yolu `process.env.OPENCODE_DB || ~/.local/share/opencode/opencode.db` (`export function opencodeDb()`). (b) `mdk-orca.mjs` `kos` sonundaki ölçüm kaydı (`:44-45`): worktree yoluyla `opencodeOturumu(opencodeDb(), yol)`; sonuç varsa `--token`, `--maliyet`, `--oturum <ilk id>` eklenir.
  - Kapı: `node test/orca-token.test.mjs`

- [x] 241. Claude oturumlarını story'ye bağlamak (planlayıcı ve oturum içi kodcu)
  - Kabul: Verilen bir story'nin zaman penceresinde ana oturumda harcanan token, olunca bağlanır, beklenen o story'ye "planlayıcı, yaklaşık" diye yazılır; Verilen Epic'in geliştirmesi başlamadan harcanan token, olunca bağlanır, beklenen Epic'in planlama satırına gider; Verilen kodcu claude oturumu kayıtta oturum kimliğiyle var, olunca bağlanır, beklenen planlayıcıya ikinci kez sayılmaz; Verilen alt ajan (oturum içi kodcu) harcaması, olunca bağlanır, beklenen ana oturumdan ayrı "alt ajan" diye sayılır; Verilen hiçbir pencereye düşmeyen token, olunca bağlanır, beklenen "bilinmeyen" satırında görünür
  - Kabul onayı: evet
  - Ne: (a) `panel/claude.mjs`: yalnız yeni export `claudeKayitlari(projeDizini, kok = process.env.CLAUDE_PROJECTS || ~/.claude/projects)` → `[{ ts (ms), model, oturum (sessionId), altajan (bool), agentId, giris, cikis, cacheOkuma, cacheYazma, toplam }]`; var olan `dosyalar()`/`oku()` yeniden kullanılır, `message.id` tekilleştirmesi aynı; `projeDizini` null ise cwd süzgeci yok (tüm projeler; abonelik paydası için); `claudeKullanim` davranışı değişmez. (b) `mdk-tuketim.mjs`: `export function storyPencereleri(commitler)` — girdi `[{ ts (ms), konu }]` (git log, eskiden yeniye); `epic N: ac` → Epic başlangıcı, `epic N: gelistir` → geliştirme başlangıcı, `adım M: …` → story M'nin bitişi, başlangıcı aynı Epic'in bir önceki story bitişi ya da `gelistir`; story → Epic eşlemesi ikinci argüman `{ [story]: epic }`. Çıktı `{ storyler: [{ story, epic, bas, bit }], planlama: [{ epic, bas, bit }] }`. `export function bagla(kayitlar, pencereler, haricOturumlar = [])` → `{ story: { [M]: kova }, planlama: { [N]: kova }, bilinmeyen: kova, yaklasik: true }`, kova = `{ ana, altajan, modeller: { [model]: token } }` (token = kaydın `toplam`'ı). Story penceresi `(bas, bit]`, planlama `[bas, bit)`; `haricOturumlar`'daki oturumlar hiç sayılmaz. `storyPencereleri` çıktısında `story` sayı, `epic` dize.
  - Kapı: `node test/maliyet-bagla.test.mjs`

- [x] 242. Abonelikler ve maliyet hesabı
  - Kabul: Verilen ücreti bilinen abonelik ve dönemde toplam token, olunca bir story'nin payı hesaplanır, beklenen pay ücret çarpı story token'ının dönem toplamına oranı olur; Verilen ücreti girilmemiş abonelik, olunca hesaplanır, beklenen tutar yerine "ücret girilmedi" denir; Verilen kotası bilinmeyen abonelik, olunca hesaplanır, beklenen kota yüzdesi verilmez; Verilen fiyatı "tahmin" olan model, olunca API maliyeti hesaplanır, beklenen tutar "tahmin" işaretiyle döner; Verilen yenileme günü 7, olunca 5 Aralık'ın dönemi sorulur, beklenen 7 Kasım ile 6 Aralık arası
  - Kabul onayı: evet
  - Ne: (a) `fiyat.json`: yeni `abonelikler` dizisi, her öğe `{ ad, ucret, paraBirimi, yenilemeGunu, kotaBirimi, kota, kaynak, kapsar: ["claude/", "opencode-go/", …] }` (model öneki eşlemesi); bilinmeyen değer `null`. `claude` altına haiku/opus fiyatı ve kaynağı; doğrulanamayan "tahmin". (b) `mdk-tuketim.mjs`: `export function abonelikBul(fiyat, model)` (en uzun `kapsar` öneki), `export function donem(abonelik, tarih)` → `{ bas, bit }` (yerel gün, `YYYY-AA-GG`; yenileme günü ayın gün sayısını aşarsa ayın son günü), `export function maliyetHesapla({ model, token, giris, cikis, cacheOkuma, cacheYazma }, fiyat, paydalar)` → `{ abonelik, pay, payNot, kotaYuzde, apiUsd, kaynak }`: `paydalar[abonelik.ad]` dönemdeki tüm token; `ucret` null → `pay: null, payNot: 'ücret girilmedi'`; `kota` ya da `kotaBirimi` null → `kotaYuzde: null`; API fiyatı `fiyat.claude[model]` ya da `fiyat.api[model]`, yoksa `apiUsd: null`; `kaynak` fiyatın `kaynak` alanı ("tahmin" içerirse "tahmin").
  - Kapı: `node test/maliyet-hesap.test.mjs`

- [x] 243. Rapor komutu: `node mdk-maliyet.mjs [--epic N] [--ay YYYY-AA] [--json]`
  - Kabul: Verilen bir ayın kayıtları, olunca rapor istenir, beklenen gün, Epic, story ve yürütücü bazında toplamlar ile biten story başına ortalama görünür; Verilen bir Epic numarası, olunca rapor istenir, beklenen yalnız o Epic'in story'leri ve planlama satırı görünür; Verilen token'ı olmayan kayıtlar, olunca rapor istenir, beklenen bunlar sayılarıyla "bilinmeyen" satırında görünür, sıfır sayılmaz; Verilen JSON isteği, olunca rapor istenir, beklenen aynı toplamlar ayrıştırılabilir JSON olarak döner; Verilen saniye ve milisaniye karışık zaman damgaları, olunca rapor istenir, beklenen kayıtlar doğru güne düşer; Verilen ücreti bilinen abonelik, olunca rapor istenir, beklenen abonelik özetinde dönem, kullanılan token ve pay görünür
  - Kabul onayı: evet
  - Ne: yeni `mdk-maliyet.mjs`. Kök `process.env.MDK_DIZIN || '.'`. Okur: `metrikler.jsonl` (`tur` alanı olmayan deneme kayıtları ve `tur: 'kapi'`; `ts < 1e12 ? ts*1000 : ts`), `fiyat.json`, `parse(tumPlanMetni(kok))` (`panel/plan.mjs`, `mdk-arsiv.mjs`) ile story → Epic, `git log --reverse --format=%at%x09%s` ile `storyPencereleri`, `claudeKayitlari(kok)` + `bagla` (kayıtlardaki `oturum`lar hariç), abonelik paydaları (Claude: `claudeKayitlari(null)` yani tüm projeler; Go: `opencodeDb()`'deki tüm oturumların dönem toplamı; agy: kayıtlar). Süzgeç: `--ay` (varsayılan bu ay), `--epic`. Metin çıktısı bölümleri: `ABONELİKLER`, `GÜN`, `EPIC`, `STORY`, `YÜRÜTÜCÜ / MODEL`, `ORTALAMA` (biten story başına token ve API eşdeğeri), `BİLİNMEYEN` (token'sız kayıt sayısı + pencere dışı Claude token'ı). `--json` → `{ ay, epic, abonelikler, gun, epicler, storyler, yurutuculer, ortalama, bilinmeyen }`:
    - `storyler[N] = { epic, baslik, bitti (PLAN'da [x]), kayit, token (token'lı kayıt yoksa null), maliyet, claude: { ana, altajan } (bağlanan, yaklaşık), pay }`; `epicler[N] = { token, planlama (bağlanan Claude planlama token'ı), story (sayı) }`; `gun['YYYY-AA-GG'] = { token, kayit }`; `yurutuculer['<yurutucu> <model>'] = { token, kayit }` (yalnız token'lı kayıtlar token'a eklenir).
    - `ortalama = { story: biten story sayısı, token: (biten story'lerin kayıt token'ı + bağlanan Claude token'ı) / story }`.
    - `bilinmeyen = { kayit: token'sız deneme kaydı sayısı, claude: { ana, altajan } (pencere dışı) }`.
    - `abonelikler[] = { ad, donem: {bas, bit}, token (dönemdeki MDK kayıtlarının token'ı), toplam (payda = max(kaynak dönem toplamı, token)), pay (ucret × token / toplam ya da null), payNot, kotaYuzde }`; dönem `donem(abonelik, min(bugün, ayın son günü))`.
    - Süzgeçler: `--ay` kayıtları yerel ayına göre seçer; `--epic` story/Epic bölümlerini ve bilinmeyen sayısını o Epic'e daraltır. `tur: 'inceleme'` kayıtları sayılmaz. Pencereyle bağlanan tutarlar `yaklasik` işaretli.
  - Kapı: `node test/mdk-maliyet.test.mjs`

## Epic 61 — Masaüstü uygulaması: kabuk ve ekranlar
- Durum: gelistirme
- Figma: https://www.figma.com/design/ov6dUo0vLvaZXGgBout9L2/?node-id=103-30
- Ana: claude

- [x] 244. Uygulama iskeleti: pencere açılır, panel sunucusu arka planda kendiliğinden çalışır
  - Kabul: Verilen uygulama başlatılır, olunca açılır, beklenen panel sunucusu boş bir yerel portta kendiliğinden çalışır ve pencere onun verisiyle dolar; Verilen uygulama kapatılır, olunca kapanır, beklenen sunucu da durur ve arkada süreç kalmaz; Verilen 4747 portu doluysa, olunca başlatılır, beklenen başka bir boş port seçilir ve uygulama yine açılır; Verilen ekran bir veri ister, olunca köprüden sorar, beklenen yanıt yalnız yerel sunucudan gelir (internete çıkılmaz)
  - Kabul onayı: evet
  - Ne: yeni `uygulama/package.json` (ad `mdk-masaustu`, `main: ana.mjs`, betikler `start: electron .`; electron yalnız devDependency, sürüm `npm install -D electron` ile belirlenir); yeni `uygulama/kopru.mjs` (~80 satır, Electron'suz, test edilebilir): `uygulamaBaslat({ kok })` → `panel/sunucu.mjs:25` `baslat(kok, 0)` ile sunucu açar, `{ taban: 'http://127.0.0.1:<port>', kapat }` döner; `apiCagir(taban, yol, govde?)` yalnız `taban` ile başlayan adreslere `fetch` (GET/POST JSON); `olayDinle(taban, geriCagir)` `/olay` SSE akışını satır satır okur, `{ durdur }` döner. Yeni `uygulama/ana.mjs` (~60 satır): `app.whenReady` → `uygulamaBaslat({ kok: MDK_PROJE || process.cwd() })` → `BrowserWindow` (1440×900, koyu zemin, `contextIsolation: true`, `nodeIntegration: false`, preload) → `loadFile('ekran/index.html')`; `before-quit`'te `kapat()`. Yeni `uygulama/preload.cjs`: `contextBridge.exposeInMainWorld('mdk', { api, olay })` (ipcRenderer ↔ ana süreçteki `apiCagir`/`olayDinle`). `uygulama/ekran/index.html` şimdilik boş iskelet (sol / orta / sağ bölmeler + durum çubuğu). Kök `.gitignore` zaten `node_modules/` içeriyor.
  - Kapı: `node test/uygulama-kopru.test.mjs`

- [x] 245. Pano ekranı: istek kutusu, onay bekleyenler, çalışan koşular, bu ay maliyet, son olaylar
  - Kabul: Verilen onay bekleyen bir Epic var, olunca Pano açılır, beklenen "Onay bekleyenler" kartında o Epic ve story/senaryo sayısı görünür; Verilen hiç onay bekleyen yok, olunca Pano açılır, beklenen kartta "Onay bekleyen yok" yazar; Verilen istek kutusuna bir iş yazılıp "Plan modunda başlat"a basılır, olunca gönderilir, beklenen iş yapılacaklara eklenip Epic'e çevrilir ve yeni Epic listede görünür; Verilen son commit'ler, olunca Pano açılır, beklenen "Son olaylar"da en yeni dört olay tarihiyle görünür
  - Kabul onayı: evet
  - Ne: yeni `uygulama/ekran/pano.mjs` (~150 satır, saf işlevler + DOM bağlama): `panoVerisi(durum)` → `{ onayBekleyen: [...], kosular: [...], maliyet, olaylar: [...] }` (`/api/durum` alanlarından: `epikler`, `simdi`, `gecmis`, `claude`); `panoHtml(veri)` Figma 103:108 düzeni (başlık "Ne geliştirmek istiyorsun?", istek kutusu, üç kart, son olaylar). `onayBekleyen` öğesi `{ no, ad, story, senaryo }` (numaralı, tamamlanmamış Epic'te bitmemiş, `kabul`'ü olan ve `kabulOnay` olmayan story'ler; senaryo = onlardaki `kabul` sayısı; kaynak `durum.plan.kategoriler`); `olaylar` = `durum.gecmis[].commit` `{ mesaj, tarih }` yeniden eskiye ilk 4; boş durumda düşmez; metinler HTML kaçışlı. `istekGonder(baslik, api)`: boşsa `{ tamam:false, hata }` ve çağrı yok; yoksa `api('/api/yapilacak', { islem:'ekle', baslik })` → yanıtın `liste.at(-1).id` → `api('/api/yapilacak-epic', { id })` → `{ tamam:true, ... }`. Modül içe aktarılınca DOM'a dokunmaz (DOM bağlama ayrı `panoBagla()`). Stil `uygulama/ekran/stil.css` (Figma renkleri: zemin #1E1E1E, bölme #252526, kenar #333, vurgu #D97757, sarı #D29922, yeşil #3FB950).
  - Kapı: `node test/uygulama-pano.test.mjs`

- [x] 246. Epic ekranı: Epic listesi, Epic ayrıntısı, senaryolar ve kararlar
  - Kabul: Verilen solda bir Epic seçilir, olunca ayrıntı açılır, beklenen sağda durum adımları, story'ler, her story'nin senaryoları ve Kabul onayı durumu görünür; Verilen onay bekleyen story'de "Kabul onayla"ya basılır, olunca gönderilir, beklenen story'ye onay yazılır ve ekran kendiliğinden yenilenir; Verilen Epic için "Yorum" yazılıp gönderilir, olunca kaydedilir, beklenen yorum karar olarak kaydedilir ve onay sayılmaz; Verilen yorum boş, olunca gönderilmek istenir, beklenen gönderilmez ve uyarı görünür
  - Kabul onayı: evet
  - Ne: yeni `uygulama/ekran/epic.mjs` (~180 satır): `epicListesi(durum)` → yalnız numaralı Epic'ler, yeniden eskiye, `{ no, ad, durum, onayBekliyor }`; `epicAyrinti(durum, no)` → `{ no, ad, durum, adimlar: [{ no, baslik, bitti, senaryolar (= kabul), onayli (= kabulOnay) }] }` ya da `null`; `epicHtml(liste, ayrinti)` Figma 103:30 sol + sağ bölme (durum adımları Analiz/Tasarım/Geliştirme/Tamamlandı, "Kabul onayla" düğmesi; metin kaçışlı). `kabulOnayla(no, api)` → `api('/api/kabul-onay', { adim: no })`; `kararGonder({ epic, tur, metin }, api)` → `red/yorum` metni boşsa çağrı yapmadan `{ tamam:false, hata }`, yoksa `api('/api/karar', …)`. İçe aktarımda DOM'a dokunmaz. Ortada bu Epic'te iş dosyası (`epic/<no>/is.md`) okunur gösterilir (sohbet sonraki Epic'te). Kararlar var olan API'lerle: `/api/kabul-onay`, `/api/karar` (`onay|red|yorum`, `red/yorum` metin zorunlu, `panel/karar.mjs:40`). Ekran `/olay` ile kendiliğinden yenilenir. `panel/sunucu.mjs`'e `GET /api/epic-is?no=` → `{ no, is }` (`no` yalnız `/^\d+(\.\d+)?$/`, değilse 400; dosya yoksa `is: null`).
  - Kapı: `node test/uygulama-epic.test.mjs`

- [x] 247. Durum çubuğu: abonelik payı, kota, Orca ve git durumu
  - Kabul: Verilen bu ayın maliyet verisi, olunca uygulama açılır, beklenen durum çubuğunda Claude Pro payı ve her aboneliğin durumu görünür; Verilen bir aboneliğin ücreti girilmemiş, olunca gösterilir, beklenen tutar uydurulmaz ve "ücret girilmedi" yazar; Verilen Orca kapalı, olunca durum çubuğu yenilenir, beklenen "Orca kapalı" görünür ve uygulama çalışmaya devam eder
  - Kabul onayı: evet
  - Ne: `panel/sunucu.mjs`: `GET /api/maliyet?ay=YYYY-AA` → `node mdk-maliyet.mjs --ay <ay> --json` çıktısı (60 sn önbellek, hata olursa `{ hata }`); `GET /api/orca` → `node mdk-orca.mjs hazir` çıkış koduna göre `{ hazir: bool }` (30 sn önbellek). `ay` yalnız `/^\d{4}-\d{2}$/`, değilse 400. `/api/orca` alt süreci `MDK_ORCA`'yı ortamdan devralır. Yeni `uygulama/ekran/durum-cubugu.mjs` (~70 satır): `cubukVerisi(maliyet, orca, depo)` → `[{ metin, tur }]`; abonelik başına parça: ücret varsa `pay` iki basamak Türkçe ondalıkla `"0,91 $ / 20 $"`, `ucret === null` → "ücret girilmedi" (tutar yok), `kotaYuzde` varsa `%<n>`; `orca.hazir` → "Orca bağlı" / "Orca kapalı"; maliyet `null` ya da `hata` → "maliyet okunamadı"; hiçbir girdi düşürmez.
  - Kapı: `node test/uygulama-durum-cubugu.test.mjs`

- [x] 248. Paketleme: macOS .dmg ve Windows .exe
  - Kabul: Verilen Mac'te paketleme komutu, olunca çalışır, beklenen açılabilir bir .dmg üretilir; Verilen paket ayarları, olunca denetlenir, beklenen hem macOS hem Windows hedefi tanımlıdır ve uygulama MDK betiklerini paketin içinden bulur; Verilen paket uygulama açılır, olunca proje klasörü seçilmemişse, beklenen klasör seçme penceresi çıkar ve seçim hatırlanır
  - Kabul onayı: evet
  - Ne: `uygulama/package.json`: electron-builder devDependency, `build` alanı (`appId`, `mac.target: dmg`, `win.target: nsis`, `extraResources`: MDK kökündeki `*.mjs`, `panel/`, `esit/`), betik `paket`. `uygulama/ana.mjs`: proje klasörü `app.getPath('userData')/ayar.json`'dan; yoksa `dialog.showOpenDialog` ile seçilir ve kaydedilir. Yeni `uygulama/ayar.mjs` (saf): `ayarOku(dosya)` → `{ proje: string|null }` (yok/bozuk → null), `ayarYaz(dosya, ayar)`, `projeGecerli(dizin)` (klasör var ve `PLAN.md` içeriyor). Paketliyken MDK betikleri `process.resourcesPath` altından bulunur. İmza ve otomatik güncelleme yok. Windows paketi Windows PC'de elle denenir.
  - Kapı: `node test/uygulama-paket.test.mjs`

- [x] 249. Ekranları pencereye bağla: Pano, Epic listesi/ayrıntısı ve durum çubuğu gerçek pencerede görünür
  - Kabul: Verilen uygulama başlatılır, olunca açılır, beklenen panel sunucusu boş bir yerel portta kendiliğinden çalışır ve pencere onun verisiyle dolar; Verilen solda bir Epic seçilir, olunca ayrıntı açılır, beklenen sağda durum adımları, story'ler, her story'nin senaryoları ve Kabul onayı durumu görünür; Verilen bu ayın maliyet verisi, olunca uygulama açılır, beklenen durum çubuğunda Claude Pro payı ve her aboneliğin durumu görünür; Verilen onay bekleyen story'de "Kabul onayla"ya basılır, olunca gönderilir, beklenen story'ye onay yazılır ve ekran kendiliğinden yenilenir
  - Kabul onayı: evet
  - Not: 244-247 kapıları yalnız saf işlevleri sınadı; gerçek pencere boş iskelet kaldı. Senaryolar 244/246/247'nin onaylı senaryolarından aynen alındı. Kullanıcı onayladı (2026-12-05).
  - Ne: yeni `uygulama/ekran/ekran.mjs` (~120 satır): `export async function ekraniKur({ belge, mdk })` → `{ epicSec(no), panoyaDon(), yenile() }`. Açılışta `mdk.api('/api/durum')`, `/api/maliyet?ay=<bu ay>`, `/api/orca`; `#orta`'ya `panoHtml(panoVerisi(durum))`, `#sol`'a `epicListesi` satırları (`<div data-epic="NO">`, Pano'ya dönüş satırı), `#durum`'a `cubukVerisi(...)` parçaları. `epicSec(no)` → `epicAyrinti` + `/api/epic-is?no=` ile `epicHtml` (orta + sağ). `mdk.olay(cb)` ile abone olur; olayda açık ekranı (Pano ya da seçili Epic) yeniden çizer. Tıklamalar `#sol`/`#orta`/`#sag` üzerinde olay yetkilendirmesiyle (`data-epic`, "Kabul onayla" → `kabulOnayla`, istek kutusu → `istekGonder`). İçe aktarımda DOM'a dokunmaz; dosya sonunda `if (globalThis.window?.mdk) ekraniKur({ belge: document, mdk: window.mdk })`. `uygulama/ekran/index.html`: satır içi `<style>` kalkar, `<link rel="stylesheet" href="stil.css">`, `<script type="module" src="ekran.mjs">`; `ekran.js` silinir. `stil.css`'e üç bölmeli ızgara (sol 260px, orta, sağ 340px, alt 28px durum çubuğu) ve Figma renkleri (zemin #1e1e1e, bölme #252526, vurgu #d97757). `ana.mjs`'te olaylar `mdk:olay` kanalına iletilmiyorsa `olayDinle` ile ilet. **Bilinen hata (planlayıcı buldu):** panel sunucusu betikleri (`/api/maliyet`, `/api/orca`, testler, radar) `process.execPath` ile başlatır; Electron ana sürecinde bu Electron ikilisidir, betik yerine yeni uygulama açılır ve istek dönmez. `ELECTRON_RUN_AS_NODE`'u ana sürecin `process.env`'ine YAZMA: Electron'un GPU/ekran yardımcı süreçleri de devralır ve uygulama çöker (denendi). Çözüm: yeni `uygulama/sunucu-cocuk.mjs` (~30 satır) `baslat(kok, 0)` çağırır, `{"port":N}` satırını stdout'a basar, stdin kapanınca (ebeveyn öldü) ya da SIGTERM'de sunucuyu kapatıp çıkar. `kopru.mjs` `uygulamaBaslat({ kok })` artık bunu `spawn(process.execPath, [sunucu-cocuk.mjs, kok], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: ['pipe','pipe','inherit'] })` ile açar, port satırını bekler (15 sn zaman aşımı → hata), `kapat()` çocuğu sonlandırıp çıkışını bekler; dönen `{ taban, kapat }` aynı kalır (düz Node'da da çalışır, `test/uygulama-kopru.test.mjs` geçmeli). `ana.mjs`'teki `if (app.isPackaged) process.env.ELECTRON_RUN_AS_NODE = '1'` satırı silinir. Durum çubuğu yenilemesi `yenile()`'yi beklemeden ayrı başlasın.
  - Kapı: `node test/uygulama-ekran.test.mjs && node test/uygulama-ekran-e2e.test.mjs`

- [x] 250. Pano istek kutusu: canlı güncelleme yazılanı silmez, gönderim sonucu görünür kalır
  - Kabul: Verilen kutuya bir iş yazılıyor, olunca canlı güncelleme gelir, beklenen yazılan metin ve odak kaybolmaz; Verilen istek kutusuna bir iş yazılıp "Plan modunda başlat"a basılır, olunca gönderilir, beklenen iş yapılacaklara eklenip Epic'e çevrilir, yeni Epic listede görünür ve "Epic N oluşturuldu" mesajı güncellemelerden sonra da durur; Verilen kutu boş, olunca düğmeye basılır, beklenen gönderilmez ve uyarı görünür, güncellemede kaybolmaz; Verilen gönderim sürüyor, olunca düğmeye tekrar basılır, beklenen düğme "Gönderiliyor…" olur ve ikinci Epic açılmaz
  - Kabul onayı: evet
  - Not: Kullanıcı uygulamada denedi, hiçbir şey olmadı (2026-12-05). Sebep: gerçek projede birkaç saniyede bir gelen olay Pano'yu baştan çiziyor (`orta.innerHTML`), kutudaki metin ve sonuç mesajı siliniyor; kapı 249 olaysız sahte projede koştuğu için görmedi.
  - Ne: `uygulama/ekran/ekran.mjs` (olay işleyici ve istek formu, ~40 satır): Pano açıkken olayda `#orta` baştan çizilmez; ya yalnız kartlar bölümü (`.kartlar` ve "Son olaylar") yenilenir ya da yeniden çizimden önce `#istek-metin` değeri, odak/imleç ve `#istek-durum` metni saklanıp geri konur. Gönderimde düğme `disabled` ve metni "Gönderiliyor…", bitince eski hâline; gönderim sürerken ikinci gönderim yok sayılır. Başarıda kutu boşalır, mesaj "Epic N oluşturuldu" bir sonraki gönderime kadar kalır. Gerekirse `uygulama/ekran/pano.mjs`'e kartları ayrı üreten `panoKartlarHtml(veri)` (var olan `panoHtml` aynı çıktıyı vermeye devam eder; `test/uygulama-pano.test.mjs` geçmeli).
  - Kapı: `node test/uygulama-istek-e2e.test.mjs && node test/uygulama-pano.test.mjs && node test/uygulama-ekran.test.mjs`

## Epic 62 — Pano'dan Claude oturumu
- Durum: gelistirme
- Ana: claude
- Figma: https://www.figma.com/design/ov6dUo0vLvaZXGgBout9L2/?node-id=103-30

- [x] 251. Oturum yöneticisi: uygulama Claude Code'u arka planda plan modunda başlatır, olayları sade biçimde verir
  - Kabul: Verilen bir Epic ve ilk istem, olunca oturum açılır, beklenen Claude plan modunda proje klasöründe başlar ve yanıtı parça parça gelir; Verilen Claude bir soru soruyor (AskUserQuestion), olunca soru gelir, beklenen seçenekleriyle "soru" olayı çıkar ve verilen cevap Claude'a iletilir; Verilen Claude bir araç için izin istiyor, olunca izin gelir, beklenen "izin" olayı çıkar, "İzin ver" aracı çalıştırır, "Reddet" notla geri çevirir; Verilen Claude planını sunuyor (ExitPlanMode), olunca plan gelir, beklenen "plan" olayı plan metniyle çıkar, onay planı kabul eder, yorum geri çevirip yorumu iletir; Verilen oturum bitti ve uygulama kapandı, olunca aynı Epic için "devam" istenir, beklenen kaydedilmiş oturum kimliğiyle aynı oturum sürer
  - Kabul onayı: evet
  - Kabul onayı: evet
  - Not: Kullanıcı kararı (2026-12-05): Orca "Claude Chat" gibi; SDK yalnız `uygulama/` bağımlılığı. Bkz. `epic/62/is.md`.
  - Ne: (a) `uygulama/package.json` `dependencies`'e `@anthropic-ai/claude-agent-sdk` (`npm install @anthropic-ai/claude-agent-sdk` ile, `uygulama/` içinde; sürüm npm belirler). (b) yeni `uygulama/oturum.mjs` (~170 satır): `export function oturumAc({ kok, epic, istem, mod = 'plan', devam = false, olay, sorgu })`. `sorgu` verilmezse `(await import('@anthropic-ai/claude-agent-sdk')).query`; `process.env.MDK_OTURUM_SAHTE` doluysa o yoldaki modülün `query`'si kullanılır (test/e2e için). Giriş akışlı: içte bir kuyruk + `async function*` üreteci `{ type:'user', message:{ role:'user', content: metin }, parent_tool_use_id:null, session_id:'' }` verir; ilk öğe `istem`. Seçenekler: `{ cwd: kok, permissionMode: mod, includePartialMessages: true, canUseTool, ...(devam && kimlik ? { resume: kimlik } : {}) }`; kimlik `<kok>/epic/<epic>/oturum.json` `{ oturum }`'dan okunur. Çıkan iletiler `olay(o)` ile sade olaya çevrilir: `stream_event` içindeki `content_block_delta` metin parçası → `{ tur:'metin', parca }`; `assistant` iletisindeki `tool_use` (AskUserQuestion/ExitPlanMode dışı) → `{ tur:'arac', ad, ozet }` (özet: `file_path`/`command`/`pattern`'dan ilki, 120 karakter); `system` `subtype:'init'` → kimlik `epic/<epic>/oturum.json`'a yazılır (`mkdirSync recursive`) ve `{ tur:'basladi', oturum }`; `result` → `{ tur:'bitti', maliyet: total_cost_usd, oturum }`; hata → `{ tur:'hata', ileti }`. `canUseTool(ad, girdi)`: bir `id` (artan sayı) ile bekleyen söz oluşturur; ad `AskUserQuestion` ise `{ tur:'soru', id, sorular: girdi.questions }` (her soru `{ question, options:[{label, description}] }`), `ExitPlanMode` ise `{ tur:'plan', id, plan: girdi.plan }`, diğerleri `{ tur:'izin', id, ad, ozet }`. Dönen nesne: `gonder(metin)` (kuyruğa ekler), `izinYanit(id, izin, not)` → izin doğruysa `{ behavior:'allow', updatedInput: girdi }`, değilse `{ behavior:'deny', message: not || 'Kullanıcı reddetti' }`; `soruYanit(id, cevaplar)` → `{ behavior:'allow', updatedInput: { ...girdi, answers: cevaplar } }` (cevaplar `{ [soru metni]: seçilen etiket }`); `planYanit(id, onay, not)` → onaysa allow, değilse deny + not; `modDegistir(mod)` → `q.setPermissionMode(mod)`; `durdur()` → `q.interrupt()` ve kuyruk kapanır. İçe aktarımda yan etki yok.
  - Kapı: `node test/uygulama-oturum.test.mjs` (sahte `sorgu` işleviyle; gerçek Claude çağrılmaz: sahte, verilen seçenekleri kaydeder, `canUseTool`'u AskUserQuestion / Bash / ExitPlanMode için çağırır ve dönen kararları doğrular, init/stream_event/result iletileri üretir; ikinci açılışta `resume` seçeneğinin kaydedilen kimlik olduğu sınanır)

- [x] 252. Sohbet ekranı: Epic'in orta bölmesinde Claude sohbeti, soru/izin/plan kartları ve yazma kutusu
  - Kabul: Verilen bir oturum açık, olunca Claude yanıt yazar, beklenen yanıt orta bölmede canlı akar ve kullandığı araçlar kısa satırlarla görünür; Verilen Claude soru sordu, olunca kart görünür, beklenen seçenekler düğme olur ve birine basınca cevap gider, kart "yanıtlandı" olur; Verilen Claude izin istedi, olunca "İzin ver" ya da "Reddet"e basılır, beklenen karar Claude'a gider; Verilen Claude planını sundu, olunca plan kartı görünür, beklenen "Planı onayla" ve "Yorum yaz" seçenekleri çalışır; Verilen yazma kutusuna mesaj yazılıp gönderilir, olunca gönderilir, beklenen mesaj sohbete eklenir ve Claude'a gider; Verilen mod seçici "Plan"dan "Düzenlemeleri kabul et"e alınır, olunca seçilir, beklenen oturumun modu değişir; Verilen Claude çalışıyor, olunca "Durdur"a basılır, beklenen Claude durur
  - Kabul onayı: evet
  - Kabul onayı: evet
  - Not: 251'de oturum yöneticisi gerçek Claude ile denendi (soru → cevap → "Cevabın Mavi.", oturum.json yazıldı). SDK kurulu (`uygulama/package.json`). Kapı e2e'si sohbeti `import('./sohbet.mjs')` ile `#orta`'ya kurar ve `window.mdk.oturum.ac` çağırır (Pano bağlantısı 253'te).
  - Ne: (a) `uygulama/ana.mjs`: `oturumAc` içe aktarılır; Epic no → oturum eşlemi; `ipcMain.handle('oturum:ac', (_, { epic, istem, devam }))` (kök = proje kökü, `olay` geri çağrısı `pencere.webContents.send('oturum:olay', { epic, ...o })`), `oturum:gonder`, `oturum:izin`, `oturum:soru`, `oturum:plan`, `oturum:mod`, `oturum:durdur` (`{ epic, ... }` alır, ilgili yönteme iletir; oturum yoksa `{ tamam:false }`); pencere kapanınca tüm oturumlar `durdur()`. (b) `uygulama/preload.cjs`: `window.mdk.oturum = { ac, gonder, izin, soru, plan, mod, durdur, olay(cb) }` (ipcRenderer.invoke / on, dinlemeyi bırakan işlev döner). (c) yeni `uygulama/ekran/sohbet.mjs` (~180 satır): saf işlevler `bosDurum()` (boş sohbet durumu), `kartYanitla(durum, id)` (o kartı `yanitlandi` sınıfıyla işaretler, düğmeleri kaldırır; yeni durum döner), `olayIsle`'nin `{ tur:'kullanici', metin }` olayı (kullanıcı iletisi), `sohbetHtml(durum)` (iletiler listesi + yazma kutusu `#sohbet-metin`, mod seçici `#sohbet-mod` [plan | acceptEdits], "Gönder", "Durdur"), `olayIsle(durum, olay)` → yeni durum (metin parçaları son Claude iletisine eklenir; `arac` → küçük satır; `soru` → `data-soru="id"` kartı, her seçenek `data-secenek` düğmesi; `izin` → `data-izin="id"` kartı "İzin ver"/"Reddet"; `plan` → `data-plan="id"` kartı, plan metni `<pre>` içinde, "Planı onayla"/"Yorum yaz"; `bitti` → "Hazır · $x" satırı; `hata` → kırmızı satır; yanıtlanan kart `yanitlandi` işaretlenir); metinler HTML kaçışlı. `sohbetBagla({ kap, mdk, epic })`: `mdk.oturum.olay` dinler, `olayIsle` + yeniden çizim (yazma kutusundaki metin korunur), tıklama yetkilendirmesi ile düğmeleri `mdk.oturum.*`'a bağlar, dinlemeyi bırakan işlev döner. (d) `uygulama/ekran/stil.css`: sohbet balonları, kartlar (bölme #252526, kenar #333, vurgu #D97757), yazma kutusu orta bölmenin altında sabit.
  - Kapı: `node test/uygulama-sohbet.test.mjs && node test/uygulama-sohbet-e2e.test.mjs` (birincisi saf işlevler; ikincisi gerçek pencere: test geçici dizine sahte bir `query` modülü yazar ve `MDK_OTURUM_SAHTE` ile uygulamaya verir; sahte metin akıtır, bir soru ve bir plan sorar; test düğmelere basar ve kararların sahteye ulaştığını dosyadan doğrular)

- [x] 253. Pano'dan iş gönderilince Epic açılır ve sohbette plan modunda Claude oturumu başlar
  - Kabul: Verilen Pano'ya bir iş yazılıp "Plan modunda başlat"a basılır, olunca gönderilir, beklenen Epic oluşur, uygulama o Epic'e geçer ve orta bölmede Claude plan modunda Epic'i okuyarak başlar; Verilen bir Epic'in daha önce oturumu var, olunca Epic açılıp "Devam et"e basılır, beklenen aynı oturum önceki konuşmayla sürer; Verilen bir Epic'in oturumu yok, olunca "Oturumu aç"a basılır, beklenen yeni oturum başlar; Verilen oturum başlatılamıyor (Claude yok ya da giriş yapılmamış), olunca iş gönderilir, beklenen Epic yine oluşur ve sohbette anlaşılır hata iletisi görünür
  - Kabul onayı: evet
  - Kabul onayı: evet
  - Ne: (a) `uygulama/ekran/ekran.mjs`: istek gönderimi başarılıysa `epicSec(sonuc.epic)` ve `mdk.oturum.ac({ epic, istem: ilkIstem(no, baslik) })`; `epicSec` orta bölmeye `sohbetBagla` ile sohbeti kurar (önceki bağ bırakılır); Epic iş dosyası sağ bölmede ya da sohbetin üstünde katlanır kalır. `ilkIstem(no, baslik)` (dışa aktarılır): "Epic N (başlık) için planlayıcısın. epic/N/is.md dosyasını oku ve `node mdk-epic.mjs durum` ile başla. Önce sorularını sor, sonra planı ve senaryolu ('Verilen…, olunca…, beklenen…') story taslağını sun." (b) `uygulama/ekran/epic.mjs` `epicSagHtml`: `epic/<no>/oturum.json` varlığına göre (`/api/epic-is` yanıtına `oturum: bool` eklenmesi gerekiyorsa `panel/sunucu.mjs`'te yalnız bu alan) "Devam et" (`data-oturum-devam`) ya da "Oturumu aç" (`data-oturum-ac`) düğmesi; tıklama `mdk.oturum.ac({ epic, istem, devam })`. (c) Oturum hatası `hata` olayıyla sohbette görünür, Epic oluşumunu geri almaz. (d) `uygulama/ana.mjs` `oturum:ac`: aynı Epic için açık oturum varsa hata dönmek yerine eskisi `durdur()` edilir ve yenisi açılır ("Devam et" `devam:true` ile kaydedilen kimliği sürdürür). Sohbet bağlanırken (`sohbetBagla`) yalnız o Epic'in olayları işlenir (`olay.epic`).
  - Kapı: `node test/uygulama-oturum-e2e.test.mjs && node test/uygulama-ekran.test.mjs` (gerçek pencere + `MDK_OTURUM_SAHTE`: iş gönder → seçili Epic değişir, sahteye giden ilk istem Epic no'sunu ve is.md'yi içerir; sahte ikinci açılışta `resume` aldığını kaydeder)

## Epic 63 — bu panelde geliştirilecek başka ne kaldı?
- Durum: gelistirme
- Ana: claude

- [x] 254. Onaylanan plandan story yazımı: `node mdk-epic.mjs plan-onay <no> <plan-dosyası>`
  - Kabul: Verilen plan metninde iki story bloğu (`- [ ] N.` + Kabul + Ne + Kapı) var ve Epic analizde, olunca plan onaylanır, beklenen iki story Epic başlığının altına her birinde `- Kabul onayı: evet` ile yazılır, plan `epic/<no>/plan.md`'ye kaydedilir, Epic geliştirmeye geçer ve tek commit atılır; Verilen plan metninde story bloğu yok, olunca plan onaylanır, beklenen PLAN.md değişmez ve "planda story yok" iletisiyle çıkış 1 verilir; Verilen bir story numarası PLAN.md ya da arşivdeki en büyük numaradan büyük değil, olunca plan onaylanır, beklenen hiçbir story yazılmaz ve çakışan numara söylenir; Verilen bir story'de Kabul ya da Kapı satırı eksik, olunca plan onaylanır, beklenen hiçbir story yazılmaz ve eksik story'nin numarası söylenir; Verilen is.md'de dolu Hazır çözüm yok ama planda `## Hazır çözüm` bölümü var, olunca plan onaylanır, beklenen bölüm is.md'ye eklenir ve Epic geliştirmeye geçer; Verilen ne is.md'de ne planda dolu Hazır çözüm var, olunca plan onaylanır, beklenen hiçbir şey yazılmaz ve neden söylenir
  - Kabul onayı: evet
  - Not: Kabul onayı kullanıcının bu oturumda planı ve senaryoları onaylamasından (2026-12-05, sohbette ExitPlanMode). Bkz. `epic/63/is.md`.
  - Ne: (a) yeni `mdk-plan-onay.mjs` (~100 satır, yalnız Node yerleşikleri, içe aktarımda yan etki yok): `export function planStoryleri(metin)` → `[{ no (sayı), baslik, blok (satırlar, `- [ ] N.` satırı + altındaki girintili satırlar), kabul (son `- Kabul:` değeri ya da null), kapi (`- Kapı:` değeri ya da null), senaryo (`mdk-senaryo.mjs` `senaryolar(blok)` uzunluğu) }]`; story satırı `/^- \[ \] (\d+)\.\s+(.+)$/`, blok bir sonraki story satırında, boş olmayan girintisiz satırda ya da `#` başlığında biter. `export function hazirCozumBolumu(metin)` → `## Hazır çözüm` başlığından sonraki ilk `#` başlığına kadarki gövde (başlık dahil değil) ya da null (büyük/küçük harf `toLocaleLowerCase('tr')`). `export function planiUygula(plan, no, storyler)` → yeni PLAN metni: story blokları `## Epic <no>` bölümünün sonuna (bir sonraki `## ` başlığından önce, aralarda boş satır) yazılır, her blokta son `- Kabul:` satırının hemen altına `  - Kabul onayı: evet` eklenir (blokta zaten varsa ikinci kez eklenmez). (b) `mdk-epic.mjs`: yeni `plan-onay` dalı (`karar`/`gelistir` kalıbında, ~45 satır): `kullanım: mdk-epic.mjs plan-onay <no> <plan-dosyası>`; Epic yoksa `Epic yok`; story yoksa `planda story yok`; numaralar `parse(tumPlanMetni('.'))` içindeki en büyük adım numarasından büyük değilse `story numarası çakışıyor: N`; Kabul ya da Kapı eksikse `story N: Kabul/Kapı eksik`; is.md'de `hazirCozumDolu` yanlışsa ve planda dolu `hazirCozumBolumu` yoksa `Hazır çözüm yok: is.md'ye ya da plana "## Hazır çözüm" bölümü yaz`. Hepsi `hata()` ile çıkış 1 ve dosyalara dokunmadan önce denetlenir. Geçerse: planda bölüm varsa ve is.md'de dolu değilse is.md sonuna `\n## Hazır çözüm\n<gövde>` eklenir; plan metni `epic/<no>/plan.md`'ye yazılır; PLAN.md'ye `planiUygula`, sonra Epic'te `kat.tartisma` varsa `setField(..., 'Onay', 'evet')`, ardından `setField(..., 'Durum', 'gelistirme')`; `commitEt(no, 'plan onayı')`; stdout `<n> story yazıldı`.
  - Kapı: `node test/epic-plan-onay.test.mjs`

- [x] 255. Uygulamada tek onay: "Planı onayla" story'leri yazar, Claude'a sonucu iletir
  - Kabul: Verilen Claude PLAN biçiminde iki story'li bir plan sunuyor, olunca plan kartı gelir, beklenen kartta "2 story · N senaryo" görünür; Verilen kullanıcı "Planı onayla"ya basıyor, olunca onay gönderilir, beklenen story'ler PLAN.md'ye Kabul onaylı yazılır, Claude'a onay iletilir, sohbette "Plan onaylandı · 2 story yazıldı" satırı çıkar ve sağ bölme story'leri onaylı gösterir; Verilen planda story bloğu yok, olunca "Planı onayla"ya basılır, beklenen PLAN.md değişmez, plan Claude'a nedeniyle geri çevrilir ve sohbette hata satırı görünür; Verilen kullanıcı "Yorum yaz" ile yorum gönderiyor, olunca gönderilir, beklenen PLAN.md değişmez ve yorum Claude'a iletilir
  - Kabul onayı: evet
  - Not: Ölçüldü (2026-12-06, gerçek oturum, plan modu): `canUseTool('ExitPlanMode', girdi)` girdisi `{ plan: <tam metin>, planFilePath }`. 7828436'daki onay sonrası Auto geçişi (`updatedPermissions setMode auto` + `{tur:'mod'}`) korunur: yalnız `plan-onay` başarılıysa allow.
  - Ne: (a) yeni `uygulama/tek-onay.mjs` (~50 satır, içe aktarımda yan etki yok): `export async function planOzeti(plan, mdkKok)` → `{ story, senaryo }` (`pathToFileURL(join(mdkKok,'mdk-plan-onay.mjs'))` dinamik import, `planStoryleri`; senaryo = story'lerin `senaryo` toplamı). `export async function planOnayla({ kok, mdkKok, epic, plan })`: plan geçici dosyaya (`mkdtemp`) yazılır, `spawn(process.execPath, [join(mdkKok,'mdk-epic.mjs'), 'plan-onay', String(epic), dosya], { cwd: kok, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } })`; çıkış 0 → `{ tamam:true, ...await planOzeti(plan, mdkKok) }`, değilse `{ tamam:false, hata: stderr kırpılmış (boşsa 'plan-onay başarısız') }`; geçici dosya silinir. (b) `uygulama/oturum.mjs`: `oturumAc`'a `mdkKok` (varsayılan `join(burada,'..')`) ve `planOnay` (isteğe bağlı, `async (plan) => sonuç`) seçenekleri. ExitPlanMode'da plan metni `typeof girdi.plan === 'string'` ise o, değilse `girdi.planFilePath` dosyası (okunamazsa ''); `plan` olayı `{ tur:'plan', id, plan, ozet }` (`ozet` = `planOzeti`, hata olursa null); metin bekleyen kayda saklanır. `planYanit(id, onay, not)` async: onay ve `planOnay` varsa önce `await planOnay(plan)`; `tamam` ise bugünkü allow + Auto geçişi + `{ tur:'plan-onay', story, senaryo }` olayı; değilse `{ behavior:'deny', message: 'Plan onaylanamadı: <hata>. Story\'leri PLAN.md biçiminde (- [ ] N. + Kabul + Ne + Kapı) yeniden sun.' }` + `{ tur:'hata', ileti: 'Plan onaylanamadı: <hata>' }`, mod değişmez. `planOnay` yoksa ya da onay değilse bugünkü davranış. (c) `uygulama/ana.mjs` `oturum:ac`: `oturumAc`'a `mdkKok` ve `planOnay: (plan) => planOnayla({ kok, mdkKok, epic, plan })`. (d) `uygulama/ekran/sohbet.mjs`: `plan` olayındaki `ozet` ögeye taşınır, kartta `<p class="plan-ozet">N story · M senaryo</p>`; yeni `plan-onay` olayı → `<div class="durum-satir onay">Plan onaylandı · N story yazıldı</div>`; `stil.css`'e `.onay { color:#3FB950 }`.
  - Kapı: `node test/uygulama-tek-onay.test.mjs` (yeni vakaların hepsi bu dosyada; bitmiş story'lerin kapı dosyalarına vaka eklenmez)

- [x] 256. Planlayıcıya biçim bildirimi: ilk istem, planlayıcı kuralı ve CLAUDE.md tek onayı anlatır
  - Kabul: Verilen Pano'dan yeni bir iş gönderiliyor, olunca oturum açılır, beklenen ilk istem planın story'leri PLAN.md biçiminde (`- [ ] N.`, Kabul, Ne, Kapı) ve `## Hazır çözüm` bölümüyle vermesini, onaydan sonra story yazmamasını söyler; Verilen kurallar eşitleniyor, olunca `esit/planlayici.md` okunur, beklenen "tek onay" maddesi aynı biçimi ve onayın story'leri kendiliğinden yazdığını anlatır; Verilen proje kuralları okunuyor, olunca CLAUDE.md'ye bakılır, beklenen "adımları yalnız Claude yazar" kuralının yerinde onaylanan planı `plan-onay`'ın yazdığı yazar
  - Kabul onayı: evet
  - Ne: (a) `uygulama/ekran/ekran.mjs:40-43` `ilkIstem`: var olan metnin sonuna eklenir: "Plandaki story'leri PLAN.md biçiminde yaz (`- [ ] N.` satırı, altında `- Kabul:`, `- Ne:`, `- Kapı:`), planın sonuna `## Hazır çözüm` bölümü koy. Planı onayladığımda uygulama story'leri PLAN.md'ye kendisi yazar; onaydan sonra story'leri yeniden yazma." (b) `esit/planlayici.md` "Akış" bölümüne (`:15`'ten sonra) tek madde: "- Tek onay (masaüstü uygulaması): plan story'leri PLAN.md biçiminde (`- [ ] N.` + `- Kabul:` + `- Ne:` + `- Kapı:`) ve `## Hazır çözüm` bölümüyle sunulur; kullanıcı \"Planı onayla\"ya basınca `mdk-epic.mjs plan-onay` story'leri Kabul onaylı yazar ve Epic'i geliştirmeye geçirir; story'leri yeniden yazma, kapı ve koşuyla devam et." (c) `CLAUDE.md:47` satırı: "PLAN.md'ye panel yalnız `Görev` satırını yazar; adımları Claude yazar, masaüstü uygulamasında onaylanan planın story'lerini ise `mdk-epic.mjs plan-onay` yazar (tek onay)." ve `CLAUDE.md:19` maddesinin altına bir alt madde: "  - Masaüstü uygulamasında tek onay: \"Planı onayla\" story'leri `plan-onay` ile Kabul onaylı yazar ve `gelistir` yapar; sıradaki hamle koşturmak." Başka satıra dokunma.
  - Kapı: `node test/planlayici-tek-onay.test.mjs` (yeni dosya; `uygulama-ekran.test.mjs`'e vaka eklenmez)

## Epic 64 — Uygulamada gerçek Claude Code terminali
- Durum: gelistirme
- Ana: claude

- [x] 257. Terminal yöneticisi: uygulama gerçek `claude`'u Epic başına bir terminalde (node-pty) çalıştırır
  - Kabul: Verilen bir Epic için oturum açılıyor, olunca terminal başlar, beklenen claude proje klasöründe plan modunda ve ilk istemle açılır, oturum kimliği `epic/N/oturum.json`'a yazılır; Verilen kullanıcı terminale yazıyor, olunca tuşlar gönderilir, beklenen Claude'a ulaşır; Verilen kullanıcı Epic ekranından çıkıp geri dönüyor, olunca terminal yeniden bağlanır, beklenen önceki ekran görünür ve Claude yeniden başlamaz; Verilen "Devam et"e basılıyor, olunca terminal açılır, beklenen aynı konuşma `--resume` ile sürer; Verilen uygulama kapanıyor, olunca pencere kapanır, beklenen bütün Claude süreçleri kapanır; Verilen bilgisayarda claude kurulu değil, olunca oturum açılmak istenir, beklenen terminalde "Claude Code kurulu değil" ve kurulum yolu yazar
  - Kabul onayı: evet
  - Not: Kullanıcı kararı (2026-12-06): Epic 62'nin SDK sohbeti yerine Claude Code'un kendi terminal arayüzü. `node-pty`, `@xterm/xterm`, `@xterm/addon-fit` `uygulama/package.json`'a kuruldu (planlayıcı). Bkz. `epic/64/is.md`.
  - Ne: (a) yeni `uygulama/terminal.mjs` (~130 satır, içe aktarımda yan etki yok). `export function ptyYukle()`: `createRequire(import.meta.url)('node-pty')`; macOS/Linux'ta `node_modules/node-pty/prebuilds/<platform>-<arch>/spawn-helper` varsa ve çalıştırılabilir değilse `chmodSync(…, 0o755)` (npm yükleme betiklerini engellediği için); modülü döner. `export function claudeBul(env = process.env)`: `env.MDK_CLAUDE` doluysa o; yoksa `env.PATH` dizinleri (`path.delimiter`) + `join(env.HOME ?? '', '.local', 'bin')` içinde `claude` (Windows'ta `claude.exe`, `claude.cmd`) ilk var olan; yoksa null. `export function terminalYoneticisi({ kok, pty, claude, mdkKok, kimlikUret = randomUUID, sinir = 1_000_000, veri = () => {}, cikis = () => {} })` → `{ ac, yaz, boyut, tampon, acikMi, durdur, hepsiniDurdur }`. Epic no anahtarı `String(epic)`. `ac({ epic, istem, devam = false, cols = 100, rows = 30 })`: o Epic'in terminali açıksa hiçbir şey başlatmaz, `{ tamam:true, oturum, yeni:false }`. `claude` null ise tampona `Claude Code kurulu değil.\r\nKurulum: https://claude.com/claude-code (macOS: curl -fsSL https://claude.ai/install.sh | bash)\r\n` yazar, `veri` ve `cikis(epic, null)` çağırır, `{ tamam:false, hata:'Claude Code kurulu değil' }`. Kayıtlı kimlik `<kok>/epic/<epic>/oturum.json` `{ oturum }`. `devam` ve kayıtlı kimlik varsa argümanlar `['--resume', kimlik]`; yoksa yeni kimlik `kimlikUret()`, oturum.json'a yazılır (`mkdirSync recursive`), argümanlar `['--permission-mode', 'plan', '--session-id', kimlik, istem]` (istem son). `pty.spawn(claude, args, { name: 'xterm-256color', cols, rows, cwd: kok, env: process.env })`. `spawn` hata fırlatırsa tampona `Claude başlatılamadı: <ileti>\r\n` yazılır, `veri` ve `cikis(epic, null)` çağrılır, `{ tamam:false, hata }` döner (çökme yok). `onData` → tampona eklenir (yalnız son `sinir` karakter kalır) ve `veri(epic, parca)`; `onExit(({ exitCode }))` → terminal kapalı sayılır (tampon durur), `cikis(epic, exitCode)`. `yaz(epic, v)` → `write`, `boyut(epic, c, r)` → `resize` (kapalıysa yok sayılır), `tampon(epic)` → metin ya da '', `acikMi(epic)`, `durdur(epic)` → `kill()` ve hemen kapalı sayılır, `hepsiniDurdur()` hepsine `durdur`. Yeni açılışta önceki tampon temizlenir. (b) `uygulama/ana.mjs`: `ptyYukle`, `claudeBul`, `terminalYoneticisi` içe aktarılır; yönetici `{ kok, pty: ptyYukle(), claude: claudeBul(), mdkKok, veri: (epic, parca) => send('terminal:veri', { epic, parca }), cikis: (epic, kod) => send('terminal:cikis', { epic, kod }) }` (`send` pencere yok edilmediyse `pencere.webContents.send`). IPC: `terminal:ac` (`{ epic, istem, devam, cols, rows }` → `ac` sonucu), `terminal:yaz` (`{ epic, veri }`), `terminal:boyut` (`{ epic, cols, rows }`), `terminal:tampon` (`{ epic }` → `{ acik, tampon }`), `terminal:durdur` (`{ epic }`). Pencere kapanınca ve `before-quit`'te `hepsiniDurdur()`. Var olan `oturum:*` kanallarına dokunma. (c) `uygulama/preload.cjs`: `window.mdk.terminal = { ac, yaz, boyut, tampon, durdur, veri(cb), cikis(cb) }` (invoke / on; dinlemeyi bırakan işlev döner).
  - Kapı: `node test/uygulama-terminal.test.mjs`

- [x] 258. Terminal ekranı: Epic orta bölmesinde xterm.js; Pano'dan iş gönderilince Claude terminalde başlar
  - Kabul: Verilen Pano'dan iş gönderiliyor, olunca Epic açılır, beklenen orta bölmenin tamamında Claude terminali başlar; Verilen pencere büyütülüp küçültülüyor, olunca boyut değişir, beklenen terminal yeni boyuta uyar ve satırlar bozulmaz; Verilen iş dosyası katlanır bölmede, olunca Epic açılır, beklenen iş dosyası kapalı durur ve tıklanınca açılır
  - Kabul onayı: evet
  - Ne: (a) yeni `uygulama/ekran/terminal-ekran.mjs` (~80 satır): `import { Terminal } from '../node_modules/@xterm/xterm/lib/xterm.mjs'`, `import { FitAddon } from '../node_modules/@xterm/addon-fit/lib/addon-fit.mjs'`. `export function terminalBagla({ kap, mdk, epic })`: `new Terminal({ fontFamily: 'Menlo, Consolas, monospace', fontSize: 13, cursorBlink: true, theme: { background: '#1e1e1e' } })` + `FitAddon`, `term.open(kap)`, `fit()`. Önce `mdk.terminal.veri` dinlenir (yalnız `String(olay.epic) === String(epic)`), sonra `mdk.terminal.tampon({ epic })`; tampon yanıtı gelene kadar gelen canlı parçalar atılır (tampon onları içerir; IPC sırası korunur), yanıt gelince `term.write(tampon)` ve canlı parçalar yazılır. Tampon boş ve terminal kapalıysa `term.write('Oturum yok. Sağdaki "Oturumu aç" ile başlat.\r\n')`. `term.onData(v => mdk.terminal.yaz({ epic, veri: v }))`. `ResizeObserver(kap)` → `fit()` ve `mdk.terminal.boyut({ epic, cols: term.cols, rows: term.rows })`. `mdk.terminal.cikis` → `term.write('\r\n[Claude kapandı]\r\n')`. Dönen işlev gözlemciyi, dinleyicileri ve `term.dispose()`'u bırakır. Dışa `terminalBoyutu(kap)` gerekmez; açılışta boyut `oturumBaslat`'ta `{ cols: 100, rows: 30 }` gider, bağlanınca `boyut` düzeltir. (b) `uygulama/ekran/ekran.mjs`: `epicOrtasi(is, oturum)` → `<details class="is-katla"${oturum ? '' : ' open'}>…</details><div id="terminal-kap"></div>`; `epicGoster` sohbet yerine `mdk.terminal` varsa `terminalBagla({ kap: orta.querySelector('#terminal-kap'), mdk, epic: ayrinti.no })` kurar (bırakma işlevi `sohbetBirak` değişkeninde tutulabilir; aynı Epic yeniden çizilirken yeniden kurulmaz). `oturumBaslat(no, devam)` `mdk.terminal.ac({ epic: String(no), istem: ilkIstem(no, ad), devam, cols: 100, rows: 30 })` çağırır; `tamam:false` ise sağ bölmede `hata` yazar; açılış Epic gösterilirken olduysa terminal zaten bağlı olduğu için canlı veri akar (gerekirse `epicGoster` yeniden çağrılır). Pano gönderimi bugünkü gibi `epicGoster` → `oturumBaslat(epic, false)`. Epic açılırken `bilgi.oturum` doğruysa iş dosyası kapalı. (c) `uygulama/ekran/index.html`: `<link rel="stylesheet" href="../node_modules/@xterm/xterm/css/xterm.css">`. (d) `uygulama/ekran/stil.css`: `.epic-orta` dikey esnek (yükseklik %100), `#terminal-kap { flex: 1; min-height: 0; }`, iş dosyası açıldığında en çok %40 yükseklik ve kaydırma. (e) `uygulama/package.json` `build.asarUnpack`: `["node_modules/node-pty/**"]`.
  - Kapı: `node test/uygulama-terminal-e2e.test.mjs` (gerçek pencere; `MDK_CLAUDE` sahte claude betiğini verir)
  - Not: Planlayıcı yazdı (test dosyalarını da değiştirmek gerekti: Pano gönderimi artık terminal açtığı için 253'ün e2e'si terminale göre yeniden yazıldı, uygulamayı açan diğer e2e'lere sahte claude verildi; hiçbir test gerçek Claude'u açmaz). Electron CDP'de `Browser.setWindowBounds` yok; kapı terminal kutusunu daraltarak sınar.

- [x] 259. Tek onay terminalde: Claude Code plan onayından sonra kanca story'leri Kabul onaylı yazar
  - Kabul: Verilen Claude kendi ekranında plan sunuyor, olunca kullanıcı planı onaylar, beklenen plandaki story'ler PLAN.md'ye Kabul onaylı yazılır; Verilen planda story yok, olunca plan onaylanır, beklenen PLAN.md değişmez ve Claude nedenini görür
  - Kabul onayı: evet
  - Ne: (a) yeni `mdk-plan-kanca.mjs` (kökte, ~45 satır, yalnız Node yerleşikleri): `node mdk-plan-kanca.mjs <epic>`; stdin'i JSON olarak okur (Claude Code PostToolUse girdisi). `tool_input.plan` metin değilse ya da JSON bozuksa stderr'e `Plan okunamadı: <neden>` ve çıkış 2. Plan geçici dosyaya (`mkdtempSync(join(tmpdir(), 'mdk-plan-'))`) yazılır; `spawnSync(process.execPath, [join(burada, 'mdk-epic.mjs'), 'plan-onay', epic, dosya], { cwd: girdi.cwd || process.cwd(), encoding: 'utf8' })`. Çıkış 0 → stdout'a `JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: 'Plan onaylandı: <stdout'taki "N story yazıldı"> PLAN.md\'ye Kabul onaylı (mdk-epic plan-onay). Story\'leri yeniden yazma; kapılarla ve koşuyla devam et.' } })`, çıkış 0. Değilse stderr'e `Plan onaylandı ama story'ler yazılamadı: <plan-onay stderr kırpılmış>. Story'leri PLAN.md biçiminde (- [ ] N. + Kabul + Ne + Kapı) yeniden sun.` ve çıkış 2. Geçici dosya silinir. (b) `uygulama/terminal.mjs` `terminalYoneticisi.ac`: her başlatmada (yeni ve devam) argümanlara `--settings <dosya>` eklenir (istemden önce). Dosya `join(tmpdir(), 'mdk-kanca', `${epic}-${sha1(kok).slice(0, 8)}.json`)`: `{ hooks: { PostToolUse: [{ matcher: 'ExitPlanMode', hooks: [{ type: 'command', command: `node "${join(mdkKok, 'mdk-plan-kanca.mjs')}" ${epic}` }] }] } }`. (c) `uygulama/package.json` `extraResources` kök `*.mjs`'i zaten kapsar; dokunma.
  - Kapı: `node test/uygulama-plan-kanca.test.mjs`
  - Not: Gerçek deneme (2026-12-06, uygulamada gerçek claude 2.1.337): etkileşimli Claude Code PostToolUse girdisinde planı `tool_input`'ta değil `tool_response.plan` / `tool_response.filePath`'te veriyor; kanca üçünü de okur (5d55484). Uçtan uca: plan Claude'un kendi ekranında onaylandı → story Kabul onaylı yazıldı → Epic geliştirmeye geçti → commit.

## Epic 65 — geri kalan işlerin tamamını bitirelim.
- Durum: gelistirme

- [x] 260. Kota açılış zamanı kaydedilir
  - Kabul: Verilen sağlayıcı "resets at 3pm" gibi bir kota iletisi veriyor, olunca story kota yüzünden durur, beklenen durum kaydında açılış zamanı (tarih ve saat) yazar ve iletide "yenilenme: 15:00" görünür; Verilen saat geçmişte kalıyor (ör. şimdi 16:00, "resets at 3pm"), olunca kaydedilir, beklenen açılış zamanı ertesi gün 15:00 olur; Verilen iletide açılış saati yok, olunca story kota yüzünden durur, beklenen durum kaydında açılış zamanı boş kalır ve başka hiçbir şey değişmez
  - Kabul onayı: evet
  - Ne: (a) `mdk-hata.mjs:231-256` `yenilenme(metin, simdi)`: dönüşe `ts` (ISO) eklenir. Saat biçiminde, saat geçmişte kaldıysa ertesi güne kayar; süre biçiminde değer `simdi + süre` olur. `saat` alanı aynı kalır. (b) `mdk-adim.mjs:441-449` (exit 6 dalı): `yenilenme(saglayiciMetin)?.ts` varsa `yazDurum` kaydına `acilis: <ISO>` eklenir (`yazDurum` `mdk-adim.mjs:117`, isteğe bağlı ek alan). Çıkış kodu ve iletiler değişmez.
  - Not: Planlayıcı (2026-12-06): `yenilenme`'nin dönüşü DEĞİŞMEZ (story 235 kapısı `kota-ileti.test.mjs` `{ saat }` ile deepEqual yapıyor). ISO zaman yeni `export function acilisZamani(metin, simdi = new Date())` ile `mdk-hata.mjs`'te üretilir (ISO metin ya da null); gerçek Go iletisi "resets in 1d 9h" (gün + saat) biçimini de tanır. `mdk-adim.mjs` exit 6 dalı `acilisZamani(saglayiciMetin)` kullanır. Go kotası dolduğu için kapıyı planlayıcı yazdı; kodu `mdk-rol kodcu` (kullanıcı kararı: story'ler sırayla Claude / Antigravity).
  - Kapı: `node test/kota-acilis.test.mjs` (`yenilenme` saf vakaları ve sahte opencode kota iletisiyle `durum.json` içinde `acilis`)

- [x] 261. Koşu yöneticisi: uygulama story'leri sırayla koşturur, kota dolunca bekler ve kendiliğinden sürer
  - Kabul: Verilen bir story koşturuluyor, olunca koşu başlar, beklenen story'nin işçisi proje klasöründe çalışır ve bitince sonuç düz dille ("geçti", "modeller tükendi, Haiku'ya devredilecek", "ağaç temiz değil" gibi) bildirilir, hiç çıkış kodu gösterilmez; Verilen Epic'in tamamı koşturuluyor, olunca koşu başlar, beklenen bitmemiş story'ler sırayla koşar ve biri başarısız olursa sıra orada durur; Verilen story kota dolduğu için duruyor ve açılış saati biliniyor, olunca beklenir, beklenen story o saatte kendiliğinden yeniden başlar; Verilen açılış saati bilinmiyor, olunca beklenir, beklenen 30 dakika sonra yeniden denenir; Verilen uygulama kapanıp açılıyor ve bekleyen story var, olunca uygulama açılır, beklenen bekleme sürer; Verilen bir koşu sürerken ikinci koşu isteniyor, olunca istenir, beklenen ikinci story sıraya girer, aynı anda iki koşu olmaz
  - Kabul onayı: evet
  - Ne: (a) yeni `uygulama/kosu.mjs` (~150 satır, içe aktarımda yan etki yok): `export function cikisIletisi(kod)`: 0, 2, 3, 4, 5, 6 ve 8 için düz dil, bilinmeyen kod için "beklenmeyen bir sorun". `export function kosuYoneticisi({ kok, mdkKok, adimBetigi = join(mdkKok,'mdk-adim.mjs'), spawn, simdi = Date.now, zamanlayici = setTimeout, beklemeDk = 30, olay = () => {} })` → `{ kostur(nolar), durdur(), durum() }`. Koşular tek tek ve sıralı. Her koşu `spawn(process.execPath, [adimBetigi, no], { cwd: kok, env: { ...process.env, ELECTRON_RUN_AS_NODE:'1' } })` ile başlar; son 200 çıktı satırı tutulur. Çıkış 0'da sıradakine geçilir. Çıkış 6'da `<kok>/durum.json` içindeki `acilis` (yoksa `simdi + beklemeDk`) zamanında aynı story ve kalan sıra yeniden başlar. Bekleme `<kok>/.mdk-bekleyen.json` dosyasına `{ nolar, acilis }` olarak yazılır, açılışta okunup kurulur, bitince silinir. Diğer kodlarda sıra durur. Arayüz sözleşmesi (262 bunu kullanır): `durum()` → `{ calisan: no|null, sira: [no], bekleyen: { nolar: [no], acilis: ISO } | null, son: { [no]: { kod, ileti } } }`; `olay({ tur:'basla'|'bitti'|'bekliyor'|'durdu', no, kod?, ileti, acilis?, durum: durum() })`. Ortam: `export function yolGenislet(env)` PATH'e eksikse `/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`, `~/.opencode/bin` ekler (Finder'dan açılan uygulamada `node`/`opencode` bulunsun; Windows'ta dokunmaz); spawn bu env ile yapılır. (b) `uygulama/ana.mjs`: yönetici kurulur. IPC kanalları `kosu:baslat` (`{ nolar }`), `kosu:durdur`, `kosu:durum`; olaylar `kosu:olay` ile gönderilir. Pencere kapanınca süren koşu öldürülmez (işçi kendi kaydını yazar); yalnız zamanlayıcı bırakılır. (c) `uygulama/preload.cjs`: `window.mdk.kosu = { baslat, durdur, durum, olay(cb) }`. `.gitignore`'a `.mdk-bekleyen.json` eklenir. `uygulama/package.json` `build.files`'a `kosu.mjs` eklenir.
  - Kapı: `node test/uygulama-kosu.test.mjs` (sahte `mdk-adim` betiği çıkış kodu ve `durum.json` yazar; zaman ve zamanlayıcı enjekte edilir)

- [x] 262. Epic ekranında koşu: Koştur düğmeleri, canlı satır, sonuç ve maliyet; durum çubuğunda kota saati
  - Kabul: Verilen Epic geliştirmede ve story'ler Kabul onaylı, olunca Epic açılır, beklenen her bitmemiş story'de "Koştur" ve üstte "Epic'i koştur" düğmesi görünür; Verilen bir story koşuyor, olunca canlı veri gelir, beklenen satırda "koşuyor · model · deneme 1/2 · aşama" yazar; Verilen story bitti, olunca ekran yenilenir, beklenen satırda sonuç ve story'nin token ve maliyeti görünür; Verilen sırada bekleyen story'ler var, olunca bakılır, beklenen satırlarında "sırada" yazar; Verilen kota dolu ve story bekliyor, olunca durum çubuğuna bakılır, beklenen "Kota 15:00'te açılıyor · 2 story bekliyor" yazar; Verilen story Kabul onaysız, olunca Epic açılır, beklenen o story'de "Koştur" görünmez
  - Kabul onayı: evet
  - Ne: (a) `uygulama/ekran/epic.mjs:21-73`: `storyHtml(s, kosu, maliyet)` ve `epicSagHtml(ayrinti, oturum, kosu, maliyet)` genişler. Bitmemiş ve onaylı story'de `button[data-kostur="<no>"]`; Epic'te bitmemiş onaylı story varsa `button[data-epic-kostur]`. Koşan story'de `.kosu-canli` gösterilir: `simdi` (`/api/durum`'daki `durum.json` anlık görüntüsü; `model`, `deneme`, `durum`, `aciklama`) `simdi.adim === no` ise. Koşu durumu yalnız 261'in `mdk.kosu.durum()` biçiminden okunur: `sira` içindekilerde "sırada", `bekleyen.nolar` içindekilerde "kota bekleniyor · HH:MM", `son[no]` varsa `ileti`. Bitmiş story'de `maliyet.storyler[no]` varsa "N bin token · tutar". Ölü `epicBagla`/`epicHtml` (`:75-154`) silinir. (b) `uygulama/ekran/ekran.mjs:96-174`: tıklama işleyicisi `data-kostur` → `mdk.kosu.baslat({ nolar:[no] })`, `data-epic-kostur` → bitmemiş onaylı story numaraları. `mdk.kosu.olay` ve `mdk:olay` gelince Epic ekranı yenilenir. Maliyet `/api/maliyet?ay=<bu ay>` ile alınır (var olan `maliyetOzeti` kalıbı). (c) `uygulama/ekran/durum-cubugu.mjs`: `cubukVerisi(maliyet, orca, depo, kosu)` dördüncü bağımsız değişkeni alır: `kosu.bekleyen` (261 biçimi) varsa `{ metin:"Kota HH:MM'de açılıyor · N story bekliyor", tur:'uyari' }`. Stil `uygulama/ekran/stil.css`'e.
  - Kapı: `node test/uygulama-kosu-ekran.test.mjs` (saf `storyHtml`/`epicSagHtml`/`cubukVerisi` vakaları + gerçek pencerede sahte `mdk-adim` ile "Koştur" → canlı satır → sonuç)

- [x] 263. Temizlik: eski SDK sohbeti kalkar, açık işler listesi güncellenir
  - Kabul: Verilen uygulama açılıyor, olunca Epic ekranı kullanılır, beklenen terminal, onay ve koşu bugünkü gibi çalışır, eski sohbet kodu ve bağımlılığı uygulamada yok; Verilen proje kuralları okunuyor, olunca CLAUDE.md'nin "Açık işler" bölümüne bakılır, beklenen bitmiş Faz 16 ve Epic 65 ile kapanan maddeler orada yok, kapsam dışı bırakılan elle işler kalır
  - Kabul onayı: evet
  - Ne: (a) silinir: `uygulama/oturum.mjs`, `uygulama/tek-onay.mjs`, `uygulama/ekran/sohbet.mjs`. (b) `uygulama/ana.mjs:10-11,69-105,131-142`: `oturum:*` kanalları ve içe aktarımlar kalkar. (c) `uygulama/preload.cjs:15-28`: `mdk.oturum` kalkar. (d) `uygulama/ekran/stil.css`: `.sohbet*` kuralları kalkar. (e) `uygulama/package.json`: `@anthropic-ai/claude-agent-sdk` bağımlılığı kalkar; `build.files`'a bugün eksik olan `terminal.mjs` eklenir (paketlenmiş uygulamada terminal açılmıyordu). (f) `CLAUDE.md` "Açık işler": "Faz 16 … bekliyor" ve "Karar şeridi … Faz 16" maddeleri silinir. Kapsam dışı maddeler kalır: Windows, imzalama, OpenCode Go/Google ücreti, Cursor regex, otomatik model sıralama, Talk to Figma `export_node_as_image`. (g) Planlayıcı, koşudan önce plan commit'inde eski sohbetin testlerini siler: `test/uygulama-oturum.test.mjs`, `test/uygulama-tek-onay.test.mjs`, `test/uygulama-sohbet.test.mjs`, `test/uygulama-sohbet-e2e.test.mjs`.
  - Not: Planlayıcı (2026-12-06): Kapı tek dosyaya indirildi; senaryo denetimi kapı komutundaki bütün dosyaların etiketlerini sayıyor, `uygulama-terminal-e2e.test.mjs` 257/258'in "Senaryo 3" etiketini taşıdığı için 263'ü (2 senaryo) reddediyordu. `uygulama-temizlik.test.mjs` terminal e2e'sini kendi içinde alt süreç olarak koşar (`spawnSync(process.execPath, ['test/uygulama-terminal-e2e.test.mjs'])`, çıkış 0 beklenir).
  - Kapı: `node test/uygulama-temizlik.test.mjs` (terminal e2e alt süreç olarak; dosyalar yok; `ana.mjs`/`preload.cjs`'te `oturum:` yok; `package.json`'da SDK yok, `build.files` `terminal.mjs` ve `kosu.mjs`'i içerir; uygulama gerçek pencerede açılır ve terminal bağlanır)

- [x] 264. Ekran menüsü ve Modeller ekranı
  - Kabul: Verilen uygulama açık, olunca sol bölmeye bakılır, beklenen "Pano, Modeller, Depo, Araştırma, Personalar" menüsü görünür ve seçili olan işaretlidir; Verilen "Modeller" seçiliyor, olunca ekran açılır, beklenen orta bölmede model payları, görev modelleri, model × story tablosu ve Claude harcaması uygulamanın stiliyle görünür; Verilen bir model seçiliyor, olunca tıklanır, beklenen sağ bölmede o modelin deneme sayısı, geçme oranı ve token toplamı görünür; Verilen bir görevin model sırası değiştiriliyor, olunca kaydedilir, beklenen PLAN.md'deki `Görev <tür>:` satırı güncellenir; Verilen henüz yazılmamış bir ekran seçiliyor, olunca açılır, beklenen "Bu ekran yakında" yazar
  - Kabul onayı: evet
  - Ne: (a) yeni `uygulama/ekran/menu.mjs` (~40 satır): `menuHtml(secili)`. Ögeler `pano|modeller|depo|arastirma|persona`, her biri `button[data-ekran]`. (b) yeni `uygulama/ekran/modeller.mjs` (~120 satır): `modellerOrta(snap)`, `modelSag(snap, model)` ve `modellerBagla({ kap, mdk })`. Ekranlar kendi HTML'ini uygulamanın sınıflarıyla yazar; `panel/` altından içe aktarım yapılmaz (paketlenmiş uygulamada `panel/` asar dışında durur ve görünüm uygulamaya ait olmalı). `panel/ciz.mjs` (`tokenPayiHtml`, `modelTokenCubukHtml`, `gorevModelleriHtml`, `matrisHtml`, `claudeHtml`) yalnız hangi verinin gösterileceği için kaynak. Veri `/api/durum`'dan gelir, görev modeli kaydı `POST /api/gorev-model` ile yapılır. (c) `uygulama/ekran/ekran.mjs:56-174`: `gorunum.tur` `modeller|depo|arastirma|persona` değerlerini de alır. Sol bölmede menü her zaman görünür. Yazılmamış ekran "Bu ekran yakında" gösterir. (d) `stil.css`: `.menu` ve ekran stilleri.
  - Kapı: `node test/uygulama-modeller.test.mjs` (saf HTML vakaları + gerçek pencerede, geçici proje klasöründe menü → Modeller → model seçimi → görev modeli kaydı; deponun PLAN.md'sine dokunmaz)

- [x] 265. Depo ekranı
  - Kabul: Verilen "Depo" seçiliyor, olunca ekran açılır, beklenen dal, sürüm, yayımlanmamış commit'ler ve son commit listesi görünür; Verilen "Testleri çalıştır"a basılıyor, olunca testler koşar, beklenen sonuç ekranda geçti ya da kaldı olarak görünür ve düğme koşu bitene kadar kapalı kalır
  - Kabul onayı: evet
  - Ne: yeni `uygulama/ekran/depo.mjs` (~90 satır): `depoOrta(d)` ve `depoBagla({ kap, mdk })`. Veri `/api/durum` içindeki `depo` alanından gelir, testler `/api/test` ile koşar. Kendi HTML'i (`panel/` içe aktarılmaz; `depoHtml` yalnız veri kaynağı). `uygulama/ekran/ekran.mjs`'te `depo` görünümü bu modüle bağlanır ("yakında" kalkar).
  - Kapı: `node test/uygulama-depo.test.mjs` (geçici proje klasöründe; test koşusu o klasörün küçük sahte `test/hepsi.mjs`'ini çalıştırır, deponun gerçek testlerini değil)

- [x] 266. Araştırma ekranı
  - Kabul: Verilen "Araştırma" seçiliyor, olunca ekran açılır, beklenen radar bulguları tarihleriyle görünür; Verilen bir bulgu işaretleniyor, olunca kaydedilir, beklenen işaret ekranda kalır; Verilen "Tara"ya basılıyor, olunca tarama başlar, beklenen bittiğinde liste yenilenir, tarama başarısızsa neden yazılır
  - Kabul onayı: evet
  - Ne: yeni `uygulama/ekran/arastirma.mjs` (~90 satır): `arastirmaOrta(veri)` ve `arastirmaBagla({ kap, mdk })`. Bulgular `/api/radar`'dan gelir; işaretleme `POST /api/radar-isaret`, tarama `POST /api/radar-tara` ile yapılır; eski not `/api/arastirma`'dan katlanır bölmede gösterilir. Kendi HTML'i (`panel/` içe aktarılmaz). `ekran.mjs`'te `arastirma` görünümü bağlanır.
  - Kapı: `node test/uygulama-arastirma.test.mjs` (geçici proje klasöründe; tarama sahte `gh` ile, ağa çıkmaz)

- [x] 267. Personalar ekranı
  - Kabul: Verilen "Personalar" seçiliyor, olunca ekran açılır, beklenen persona takımı kartlarla görünür; Verilen bir persona siliniyor ya da ekleniyor, olunca kaydedilir, beklenen takım dosyası güncellenir ve ekran yenilenir; Verilen bir personaya geri bildirim yazılıyor, olunca gönderilir, beklenen bildirim kaydedilir
  - Kabul onayı: evet
  - Ne: yeni `uygulama/ekran/persona.mjs` (~100 satır): `personaOrta(takim)` ve `personaBagla({ kap, mdk })`. Veri `/api/persona`'dan gelir, değişiklikler `POST /api/persona-takim` ile kaydedilir. Kendi HTML'i (`panel/` içe aktarılmaz). `ekran.mjs`'te `persona` görünümü bağlanır.
  - Not: Planlayıcı (2026-12-06): takım verisi `/api/persona`'dan değil `/api/durum` yanıtının `personaTakim` alanından gelir (`/api/persona` bir adımın persona özetini verir). Kayıt `POST /api/persona-takim` ile tüm takım gövdesi gönderilerek yapılır (`panel/persona.mjs` `takimDenetle`); geri bildirim personanın `yorumlar` dizisine eklenir. Kapının beklediği seçiciler: kart `.persona-kart`, sil `button[data-persona-sil="<i>"]`, ekleme `form#persona-ekle` (`name=ad|optimize|korluk|soru`), geri bildirim `form[data-persona-yorum="<i>"]` (`name=metin`), boş takımda "henüz persona yok". Ücretsiz kota dolu, sıra Claude'da: kapıyı planlayıcı yazdı, kod `mdk-rol kodcu`.
  - Kapı: `node test/uygulama-persona.test.mjs` (geçici proje klasöründe)

- [x] 268. Epic ekranında kararlar: tartışma, etki krokisi, Figma ve onay/ret (Akış'taki Epic çekmecesinin karşılığı)
  - Kabul: Verilen Epic tartışılmış, olunca Epic açılır, beklenen sağ bölmede tartışma özeti ve tahmini story listesi görünür; Verilen Epic'te etki krokisi var, olunca "Etki krokisi"ne basılır, beklenen kroki orta bölmede önce/sonra açılır; Verilen Epic'te Figma bağlantısı var, olunca bakılır, beklenen "Figma'da aç" bağlantısı görünür; Verilen Epic onay bekliyor, olunca "Onayla", "Reddet (not)" ya da "Figma'da çiz"e basılır, beklenen karar panelin bugünkü karar akışına (`/api/karar`) gider ve ekranda "karar gönderildi" görünür
  - Kabul onayı: evet
  - Ne: (a) `uygulama/ekran/epic.mjs`: `epicKararHtml(epik, tartisma)` (~60 satır). Tartışma özeti ve tahmini story'ler; `- Etki:` varsa `button[data-etki]`; `- Figma:` varsa bağlantı; durum analiz/tasarım ise `button[data-epic-karar="onay"|"figma"]` ve notlu ret formu. Veri `/api/epic?no=` (`{ tartisma, plan, is }`) ve `/api/durum` içindeki Epic alanlarından gelir. (b) `uygulama/ekran/ekran.mjs`: `data-etki` etki dosyasını orta bölmede `/dosya?yol=` ile `iframe` içinde açar (terminal geri dönüşte yeniden bağlanır); karar düğmeleri `POST /api/karar { epic, tur, metin }` gönderir (var olan `kararGonder` kalıbı). Stil `stil.css`'e.
  - Kapı: `node test/uygulama-epic-karar.test.mjs` (saf HTML vakaları + gerçek pencerede, geçici proje klasöründe onay → `/api/karar` kaydı)

- [x] 269. Web panelinden Akış sekmesi ve karar şeridi kalkar
  - Kabul: Verilen web paneli tarayıcıda ya da iPhone'da açılıyor, olunca sekmelere bakılır, beklenen yalnız Depo, Modeller, Araştırma ve Personalar var, Akış sekmesi ve karar şeridi yok ve panel ilk açılışta Depo'yu gösterir; Verilen eski bir `#akis` bağlantısı açılıyor, olunca panel yüklenir, beklenen Depo sekmesine düşer, hata vermez; Verilen uygulama açık, olunca Pano ve Epic ekranları kullanılır, beklenen bugünkü gibi çalışır (aynı API'ler kalır) ve Akış'tan kalkan şeylerin karşılığı uygulamada var: Epic listesi ve yapılacaklar Pano'da, "şu an" Epic ekranının canlı satırında (262), Epic kararları, etki ve Figma Epic ekranında (268)
  - Kabul onayı: evet
  - Ne: (a) `panel/index.html:672,684-693,819`: `#karar-seridi`, `#sekme-akis` ve `SEKMELER` içindeki `akis` kalkar; varsayılan sekme `depo` olur. Bilinmeyen hash `depo`'ya düşer. Akış'a özgü çizim çağrıları kalkar (`gelistirmeHtml`, `kararSeridiHtml` çağrıları). `panel/ciz.mjs` `kpiHtml` (`:1028-1063`) Akış kartını çizmez. API'lere (`panel/sunucu.mjs`) dokunulmaz, çünkü uygulama onları kullanıyor. (c) `CLAUDE.md` "Panelden karar" bölümü ve Süreç'teki "Çekmecenin UI/UX ETKİSİ" cümlesi: "panel/çekmece" yerine "uygulamanın Epic ekranı" yazılır; `karar-bekle.mjs` akışı aynı kalır. (b) Planlayıcı, koşudan önce plan commit'inde Akış'ı ya da karar şeridini arayan panel testlerini "var ya da yok" kabul edecek biçimde gevşetir (`panel/sekme.test.mjs`, `panel/kpi-sekme.test.mjs`, `panel/gelistirme.test.mjs` ve `grep -l "sekme-akis\|karar-seridi" panel/*.test.mjs` ile çıkan diğerleri). Böylece ön regresyon yeşil kalır.
  - Kapı: `node test/panel-akis-yok.test.mjs` (index.html'de `sekme-akis`/`karar-seridi` yok; `kpiHtml` Akış kartı üretmez; panel sunucusu açılır ve `/` 200 döner, `/api/durum` ve `/api/epic-is` çalışır)

- [x] 270. Etki krokisi gerçek uygulamada açılır (268 hakem bulgusu)
  - Kabul: Verilen Epic'te etki krokisi var, olunca uygulamada "Etki krokisi"ne basılır, beklenen orta bölmede "Önce" ve "Sonra" çerçeveleri panel sunucusundan yüklenir ve her biri yalnız kendi çizimini gösterir; Verilen uygulama açılıyor, olunca sayfanın güvenlik kuralına bakılır, beklenen yalnız yerel panel sunucusundan (127.0.0.1) çerçeve yüklenmesine izin verilir, başka dış kaynağa izin verilmez
  - Kabul onayı: evet
  - Not: Planlayıcı (2026-12-06): 268 kapısı geçti ama hakem üç kusur buldu ve planlayıcı doğruladı: `mdk.taban` hiç sunulmuyor (iframe `file:///dosya?…` oluyor), `index.html` CSP'si iframe'e izin vermiyor, `etkiUrl` `#once` kullanıyor ama `panel/sunucu.mjs:1357` `?goster=once|sonra` bekliyor.
  - Ne: (a) `uygulama/ana.mjs:49-52`: `ipcMain.on('mdk:taban', (e) => { e.returnValue = sunucu?.taban ?? ''; })`. (b) `uygulama/preload.cjs`: `mdk.taban = ipcRenderer.sendSync('mdk:taban')` (metin; `contextBridge` nesnesine değer olarak). (c) `uygulama/ekran/ekran.mjs:54`: `etkiUrl(yol, ek, taban)` → `${taban}/dosya?yol=<kodlanmış>&goster=${ek}` (hash yok). (d) `uygulama/ekran/index.html:5` CSP: `default-src 'self'; style-src 'self' 'unsafe-inline'; frame-src http://127.0.0.1:*` (başka kaynak eklenmez).
  - Kapı: `node test/uygulama-etki-iframe.test.mjs` (gerçek pencere, geçici proje klasöründe `etki/x.html` (`svg#once` + `svg#sonra`) ve `- Etki: etki/x.html`'li Epic: "Etki krokisi" → iki iframe'in `src`'si `http://127.0.0.1:<port>/dosya?yol=etki%2Fx.html&goster=once|sonra`; test bu adresleri Node `fetch` ile alır, 200 ve `goster` stilini doğrular; CSP meta'sı `frame-src http://127.0.0.1:*` içerir ve `*` tek başına yoktur; `window.mdk.taban` `http://127.0.0.1:` ile başlar)

- [x] 271. Koşu iletileri çıkış kodlarının gerçek anlamını söyler (Epic sonu incelemesi)
  - Kabul: Verilen story başka yürütücüye ait, olunca koşu biter, beklenen ileti bunu söyler; Verilen ön koşul eksik (kirli ağaç, kırmızı regresyon ya da kapı üretilemedi), olunca koşu biter, beklenen ileti ön koşulun sağlanmadığını söyler; Verilen story taslak ya da onay bekliyor, olunca koşu biter, beklenen ileti onay beklendiğini söyler; Verilen modeller başka koşuda kilitli, olunca koşu biter, beklenen ileti modellerin meşgul olduğunu söyler
  - Kabul onayı: evet
  - Not: Planlayıcı (2026-12-06, Epic sonu incelemesi; `mdk-incele` yorumlanabilir çıktı vermedi, planlayıcı okudu): `uygulama/kosu.mjs:12-20` 3/5/8 anlamları yanlış, 4 eksik. Anlamlar CLAUDE.md "Çıkış kodları" satırında.
  - Ne: `uygulama/kosu.mjs:12-20` `CIKIS_SOZLUGU` yalnız metinler: 3 → "bu story başka bir yürütücüye ait", 4 → "ön koşul sağlanmadı (çalışma ağacı temiz değil, regresyon kırmızı ya da kapı üretilemedi)", 5 → "taslak ya da Epic onayı bekleniyor", 8 → "modeller başka bir koşuda kilitli (meşgul)". 0, 2, 6 aynı kalır; sayısal kod iletide geçmez.
  - Kapı: `node -e "import('./uygulama/kosu.mjs').then(({cikisIletisi:c})=>{const a=require('assert');a.match(c(3),/opencode|yürütücü/i);a.match(c(4),/ön koşul|regresyon|kapı/i);a.match(c(5),/onay|taslak/i);a.match(c(8),/kilit|meşgul/i);a.doesNotMatch(c(8),/regresyon/i);a.doesNotMatch(c(5),/ortam/i);console.log('ok')})"`

## Epic 66 — Uygulama ekranında üç küçük kusur
- Durum: gelistirme

- [x] 272. Pano yalnız gerçekten süren koşuyu, Epic ekranı bitmiş Epic'i "Tamamlandı" gösterir
  - Kabul: Verilen son koşu bitti (geçti, eskale, kota ya da başka bir hatayla durdu), olunca Pano açılır, beklenen "Çalışan koşular" kartında o story yok; Verilen bir story koşuyor (regresyon, persona ya da kod aşamasında), olunca Pano açılır, beklenen kartta görünür; Verilen Epic'in bütün story'leri bitti ama PLAN'da "Durum: gelistirme" yazıyor, olunca Epic listesi ve Epic ekranı açılır, beklenen aşama "Tamamlandı" görünür; Verilen bitmemiş story'si olan ya da story'si olmayan Epic, olunca açılır, beklenen aşama PLAN'daki gibi kalır
  - Kabul onayı: evet
  - Ne: (a) `uygulama/ekran/pano.mjs:35-42` `panoVerisi`: `simdi` yalnız `durum` süren aşamalardan biriyse (`calisiyor`, `regresyon`, `persona`) `kosular`a girer; bitmiş durumlar (`gecti`, `eskale`, `saglayici`, `kilit`, `kapi_hata`, `ortam_hatasi`, `regresyon_kirmizi`) ve diğerleri girmez. (b) `uygulama/ekran/epic.mjs:8-60`: `panel/plan.mjs:163` `epicDurum` kuralı modül içinde yinelenir (içe aktarılmaz): story'si olan ve hepsi biten Epic'in durumu `'tamamlandi'`; yoksa `durum` alanı (yoksa story varsa `'gelistirme'`, yoksa `null`/var olan davranış). `epicListesi`, `epicAyrinti` ve `epicVerisi` (`kat` üzerinden; `kat`'ın story'leri hepsi bittiyse `asama` `'tamamlandi'` olur) bunu kullanır.
  - Kapı: `node -e "Promise.all([import('./uygulama/ekran/pano.mjs'),import('./uygulama/ekran/epic.mjs')]).then(([p,e])=>{const a=require('assert');const s=(d)=>({simdi:{adim:5,baslik:'x',model:'m',durum:d}});for(const d of ['gecti','eskale','saglayici','kilit','kapi_hata','ortam_hatasi','regresyon_kirmizi'])a.equal(p.panoVerisi(s(d)).kosular.length,0,d);for(const d of ['calisiyor','regresyon','persona'])a.equal(p.panoVerisi(s(d)).kosular.length,1,d);a.equal(p.panoVerisi({}).kosular.length,0);const v={plan:{kategoriler:[{no:'7',ad:'A',durum:'gelistirme',adimlar:[{no:1,baslik:'b',bitti:true}]},{no:'8',ad:'B',durum:'gelistirme',adimlar:[{no:2,baslik:'c',bitti:false}]},{no:'9',ad:'C',durum:'analiz',adimlar:[]}]}};const l=e.epicListesi(v);a.equal(l.find(x=>x.no==='7').durum,'tamamlandi');a.equal(l.find(x=>x.no==='8').durum,'gelistirme');a.equal(l.find(x=>x.no==='9').durum,'analiz');a.equal(e.epicAyrinti(v,'7').durum,'tamamlandi');a.equal(e.epicAyrinti(v,'8').durum,'gelistirme');a.equal(e.epicVerisi(v,'7').durum,'tamamlandi');a.match(e.epicSagHtml(e.epicAyrinti(v,'7')),/class=\"aktif\">Tamamlandı/);console.log('ok')})"`

- [x] 273. Sol bölmede Pano bir kez görünür
  - Kabul: Verilen uygulama açık, olunca sol bölmeye bakılır, beklenen Pano'ya yalnız menüdeki "Pano" ile dönülür, ayrı "← Pano" düğmesi yok; Verilen bir Epic açık, olunca menüden "Pano"ya basılır, beklenen Pano açılır
  - Kabul onayı: evet
  - Not: Planlayıcı: Kapı yalnız kaynak denetimi; "menüden Pano" davranışını regresyondaki `uygulama-istek-e2e` ve `uygulama-terminal-e2e` sınar (Kapı'ya eklenince senaryo etiketleri kapsamı aşıyordu). e2e testlerindeki `[data-pano]` seçicileri bu story'nin plan commit'inde menünün `[data-ekran="pano"]` düğmesine çevrildi.
  - Ne: `uygulama/ekran/ekran.mjs:84-87` `solYaz`: `<button … class="pano-don" data-pano="1">← Pano</button>` kalkar (yorum güncellenir); `data-pano` tıklama dalı varsa kalkar, menü `data-ekran="pano"` dalı (`:230-232`) aynı kalır. `uygulama/ekran/stil.css`'teki `.pano-don` kuralları kalkar.
  - Kapı: `node -e "const s=require('fs').readFileSync('uygulama/ekran/ekran.mjs','utf8');const a=require('assert');a.doesNotMatch(s,/← Pano|pano-don|data-pano=/);console.log('ok')"`

## Epic 67 — Arayüz Web Awesome bileşenleriyle: akıcı UI
- Durum: gelistirme

- [x] 274. Web Awesome altyapısı ve açık/koyu tema
  - Kabul: Verilen uygulama açılır, olunca pencere yüklenir, beklenen Web Awesome bileşenleri tanımlı olur ve konsolda hiç hata çıkmaz; Verilen uygulama açık, olunca Pano ve bir Epic gezilir, beklenen yerel dosyalar ve 127.0.0.1 dışında hiçbir adrese istek gitmez; Verilen hiç tema seçilmemiş, olunca uygulama ilk kez açılır, beklenen koyu tema ve turuncu vurgu görünür (bugünkü renkler); Verilen koyu tema açık, olunca durum çubuğundaki tema düğmesine basılır, beklenen zemin, metin, kenarlar ve bileşenler birlikte açık temaya geçer (terminal koyu kalır); Verilen açık tema seçildi, olunca uygulama kapatılıp yeniden açılır, beklenen açık tema korunur
  - Kabul onayı: evet
  - Ne:
    - `uygulama/package.json`: `dependencies`'e `@awesome.me/webawesome` eklenir (planlayıcı plan commit'inde `npm install` ile).
    - `uygulama/ekran/index.html:1-19`:
      - `<html class="wa-dark">`.
      - `../node_modules/@awesome.me/webawesome/dist-cdn/styles/webawesome.css` bağlanır.
      - `<script type="module" src="../node_modules/@awesome.me/webawesome/dist-cdn/webawesome.loader.js" data-webawesome="../node_modules/@awesome.me/webawesome/dist-cdn">` eklenir.
      - `<script type="module" src="tema.mjs">` eklenir.
      - Alt çubuk `<footer class="durum-kap"><div id="durum">…</div><wa-button data-tema size="small" appearance="plain">Açık tema</wa-button></footer>` olur. `#durum` kimliği aynı kalır, CSP değişmez.
    - `uygulama/ekran/stil.css:1-12, 37-42`:
      - `--zemin`, `--bolme`, `--kenar`, `--metin`, `--soluk` jetonları `.wa-dark` ve `.wa-light` altında tanımlanır. Koyu değerler bugünküyle aynı kalır.
      - Marka rengi `--wa-color-brand-*` jetonlarıyla #d97757'ye eşlenir.
      - `:not(:defined) { visibility: hidden }` kuralı eklenir.
      - `.durum-kap` ızgara satırı tanımlanır.
    - Yeni `uygulama/ekran/tema.mjs` (~40 satır, içe aktarımda DOM'a dokunmaz):
      - `temaOku(depo)`: `localStorage` `mdk-tema`, `try/catch`; yoksa `'koyu'`.
      - `temaUygula(belge, tema)`: `wa-dark`/`wa-light` sınıfını ve düğme metnini değiştirir.
      - `temaBagla(belge, depo)`: `[data-tema]` tıklamasında temayı değiştirir ve kaydeder.
      - Dosya sonunda, yalnız `typeof document !== 'undefined'` ise `temaBagla(document, localStorage)` çağrılır.
    - Simge gerekirse yalnız `wa-icon library="system"` kullanılır.
  - Kapı: `node test/uygulama-wa-e2e.test.mjs`. Kapıyı planlayıcı yazar. Gerçek Electron + CDP (`uygulama-istek-e2e` kalıbı) kullanılır:
    - `customElements.get('wa-button')` tanımlı olmalı.
    - `Log.entryAdded` ve `Runtime.exceptionThrown` hatası olmamalı.
    - `Network.requestWillBeSent` adresleri yalnız `file:`, `data:`, `blob:`, `devtools:` ve `http://127.0.0.1` olmalı.
    - Tema düğmesine basılınca `html.wa-light` olmalı ve `getComputedStyle(body).backgroundColor` değişmeli.
    - Aynı `--user-data-dir` ile yeniden açılınca `wa-light` korunmalı.
    - Her senaryo `Senaryo N` etiketli.
  - Not: Yürütücü Claude (`mdk-rol.mjs kodcu`). Xterm teması değişmez, etki krokisi iframe'i zaten beyaz zeminli.

- [x] 275. Pano ve menü Web Awesome ile: yükleme, bildirim, titremesiz yenileme
  - Kabul: Verilen Pano açık, olunca ekrana bakılır, beklenen istek kutusu, düğme ve kartlar Web Awesome bileşenleriyle (giriş kutusu, düğme, kart) çizilir; Verilen istek kutusuna bir iş yazılıp "Plan modunda başlat"a basılır, olunca gönderim sürer, beklenen düğme "yükleniyor" görünür ve ikinci kez basılamaz, bitince yeşil "Epic N oluşturuldu" bildirimi görünür; Verilen gönderim hata verdi, olunca sonuç döner, beklenen hata kırmızı bir uyarı kutusunda görünür ve kutudaki metin silinmez; Verilen veri değişmeden canlı güncelleme gelir, olunca bölmeler yenilenir, beklenen sol liste, kartlar ve durum çubuğu yeniden çizilmez, kaydırma yeri ve odak yerinde kalır; Verilen veri ilk kez yükleniyor, olunca Pano açılır, beklenen kartların yerinde iskelet görünür ve veri gelince yerini gerçek içerik alır; Verilen menüden bir ekran seçilir, olunca ekran açılır, beklenen menü düğmeleri Web Awesome düğmesidir ve seçili olan vurgulanır
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/pano.mjs:51-83`:
      - `panoKartlarHtml` `wa-card` kullanır.
      - `panoHtml`'de `<wa-input id="istek-metin">` ve `<wa-button type="submit" variant="brand">` kullanılır.
      - `#istek-durum` boş bir kap olur ve sonuç `<wa-callout variant="success|danger">` olarak yazılır.
      - Yeni `panoIskeletHtml()` üç kartın `wa-skeleton` hâlini verir.
    - `uygulama/ekran/menu.mjs:12-18`: `<wa-button appearance="plain" data-ekran>` kullanılır. Seçili düğme `appearance="filled"` ve `aria-current="page"` alır.
    - `uygulama/ekran/ekran.mjs`:
      - Yeni `yaz(el, html)` yardımcısı: son yazılan HTML aynıysa dokunmaz, farklıysa yazar.
      - `solYaz`, Pano kartları ve durum çubuğu (`:85-105`, `:214-221`) bu yardımcıya geçer.
      - İlk açılışta iskelet gösterilir.
      - Gönderim akışı (`:77-83`, `:296-320`):
        - Gönderim sürerken düğme `loading` ve `disabled` olur.
        - Sonuç `wa-callout` olarak yazılır.
        - Girdi değeri `wa-input` `.value` ile okunur.
  - Kapı: `node test/uygulama-pano-wa.test.mjs` (agy yazar). Saf `panoHtml`/`panoKartlarHtml`/`menuHtml`/`panoIskeletHtml` vakaları, sahte DOM'la `yaz` ve gerçek Electron'da gönderim (sahte sorgu, `uygulama-istek-e2e` kalıbı) sınanır. Her senaryo `Senaryo N` etiketli.
  - Not: Planlayıcı: kapıyı planlayıcı yazdı (agy kapı üretiminde süre aştı). Dikkat: `ekran.mjs`'teki tıklama yakalayıcıları `closest('button')` kullanıyor, `wa-button` tıklamasını kaçırır; `closest('button, wa-button')` olmalı. `gonderimGoster` (`#istek button[type=submit]`) ve istek gönderimi (`form.querySelector('input')`) de yeni öğelere göre güncellenir. Durum çubuğu metni de `yaz` ile yazılır.
  - Not: Yürütücü Antigravity (`MDK_ANA=antigravity`). Planlayıcı plan commit'inde `uygulama-pano`, `uygulama-ekran`, `uygulama-ekran-e2e`, `uygulama-istek-e2e` ve `uygulama-depo` (menü düzenli ifadesi `<button\b…data-ekran`) testlerindeki seçicileri etiketten bağımsız yapar.

- [x] 276. Epic ekranı Web Awesome ile: düğmeler, metin alanları, katlanır bölümler, geri bildirim
  - Kabul: Verilen bir Epic açılır, olunca sağ bölmeye bakılır, beklenen aşamalar rozet, story'ler kart, düğmeler Web Awesome düğmesi olarak görünür; Verilen onay bekleyen story'de "Kabul onayla"ya basılır, olunca gönderim sürer, beklenen düğme "yükleniyor" görünür, bitince story onaylı görünür ve yeşil bir bildirim çıkar; Verilen Epic'e yorum yazılıp gönderilir, olunca kaydedilir, beklenen yorum kutusu boşalır ve "kaydedildi" bildirimi görünür; Verilen analizdeki Epic'te ret notu yazılıp "Reddet"e basılır, olunca gönderilir, beklenen not Epic iş dosyasına bugünkü gibi eklenir; Verilen iş dosyası ya da tartışma katlanır bölümü açık, olunca canlı güncelleme gelir, beklenen bölüm açık kalır; Verilen bir story koşuyor, olunca canlı güncelleme gelir, beklenen terminal yeniden bağlanmaz ve story'nin "Koştur" düğmesi "yükleniyor" görünür
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/epic.mjs:98-220`:
      - `epicKararHtml`, `epicListeHtml`, story satırları ve `epicSagHtml` yerel öğeler yerine Web Awesome öğelerine geçer: `wa-button` (tüm `data-*` nitelikleri aynı kalır), `wa-textarea name="metin"`, `wa-details`, aşamalar ve rozet için `wa-badge`, story için `wa-card`.
      - Koşan story'nin düğmesi `loading` olur.
    - `uygulama/ekran/ekran.mjs:109-155, 239-354`:
      - Sağ bölme `yaz` ile yazılır.
      - Yeniden çizimden önce açık `wa-details` bölümleri (`data-katla` anahtarıyla) saklanıp geri konur.
      - Kabul onayı, karar, ret ve koşturma gönderimlerinde düğme `loading` olur ve sonuç `wa-callout` olarak yazılır.
      - Metin alanı `wa-textarea` `.value` ile okunur ve gönderimden sonra boşaltılır.
    - `uygulama/ekran/stil.css`: Epic bölümü kuralları yeni öğelere uyarlanır.
  - Kapı: `node test/uygulama-epic-wa-e2e.test.mjs`. Kapıyı planlayıcı yazar. Gerçek Electron, sahte proje ve sahte `mdk-adim` (`uygulama-epic-karar` ve `uygulama-kosu-ekran` kalıbı) kullanılır. Her senaryo `Senaryo N` etiketli.
  - Not: Yürütücü Claude. Planlayıcı plan commit'inde `uygulama-epic`, `uygulama-epic-karar`, `uygulama-kosu-ekran`, `uygulama-terminal-e2e`, `uygulama-etki-iframe` ve `uygulama-oturum-e2e` testlerindeki seçicileri etiketten bağımsız yapar.

- [x] 277. Modeller, Depo, Araştırma ve Personalar ekranları Web Awesome ile
  - Kabul: Verilen Modeller ekranı açık, olunca bir görevin modeli değiştirilir, beklenen seçim Web Awesome açılır listesiyle yapılır ve PLAN'a bugünkü gibi yazılır; Verilen Depo ekranı açık, olunca "Testleri çalıştır"a basılır, beklenen düğme test bitene kadar "yükleniyor" görünür ve sonuç geçti/kaldı rozetiyle gösterilir; Verilen Araştırma ekranı açık, olunca "Tara"ya basılır, beklenen düğme taranırken "yükleniyor" görünür ve işaret düğmeleri Web Awesome düğmesidir; Verilen Personalar ekranı açık, olunca yeni persona formu doldurulup eklenir, beklenen alanlar Web Awesome giriş ve metin alanıdır, zorunlu alan boşsa gönderilmez ve eklenen persona listede görünür; Verilen bu ekranlardan birinde veri alınamadı, olunca ekran açılır, beklenen hata kırmızı bir uyarı kutusunda görünür
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/modeller.mjs:41-75`: `<select class="gorev-model">` `<wa-select>` + `<wa-option>` olur, `change` dinleyicisi aynı kalır. Model satırı düğmeleri `wa-button` olur.
    - `uygulama/ekran/depo.mjs:16-80`: "Testleri çalıştır" `wa-button` olur ve koşu sırasında `loading` gösterir. Sonuç `wa-badge` ile gösterilir.
    - `uygulama/ekran/arastirma.mjs:18-70`: "Tara" ve işaret düğmeleri `wa-button` olur. Eski araştırma `wa-details` olur.
    - `uygulama/ekran/persona.mjs:8-40`: `wa-input`, `wa-textarea` (`required` korunur) ve `wa-button` kullanılır.
    - Dört dosyada da "Veri alınamadı" iletisi `wa-callout variant="danger"` olur.
  - Kapı: `node test/uygulama-ekranlar-wa.test.mjs` (agy yazar). Saf HTML üreticileri ve sahte DOM'la bağlama sınanır. Her senaryo `Senaryo N` etiketli.
  - Not: Planlayıcı: kapıyı planlayıcı yazdı (agy kapı üretiminde süre aşıyor). Kapı sahte kap/mdk ile koşar: Depo düğmesi `[data-test-calistir]`, sonuç `[data-test-sonuc]` öğesinde `wa-badge` (geçti `variant="success"`, kaldı `variant="danger"`); düğmede `loading` özelliği ya da niteliği. Persona formu değerleri `form.elements.<ad>.value` ile okunur ve zorunlu alan (ad, optimize) boşsa kod da göndermez. Hata iletileri `wa-callout variant="danger"`. Tıklama yakalayıcıları `closest('button, wa-button')`. Story 274'te CSP'ye `img-src data:`, 276'da `connect-src 'self' data:` eklendi (Web Awesome gömülü SVG'leri).
  - Not: Yürütücü Antigravity. Planlayıcı plan commit'inde `uygulama-modeller`, `uygulama-depo`, `uygulama-arastirma` (sahte DOM seçicileri `button, wa-button` ve `details, wa-details`) ve `uygulama-persona` testlerindeki seçicileri etiketten bağımsız yapar.

- [x] 278. Ekran geçişleri yumuşar, "hareketi azalt" ayarına uyar
  - Kabul: Verilen Pano açık, olunca menüden başka bir ekrana ya da bir Epic'e geçilir, beklenen orta ve sağ bölme kısa ve yumuşak bir geçişle (yaklaşık 180 ms) değişir; Verilen sistemde "hareketi azalt" açık, olunca ekran değişir, beklenen geçiş oynamaz ve içerik hemen değişir; Verilen bir geçiş sürüyor, olunca kullanıcı hızlıca başka bir ekrana basar, beklenen son seçilen ekran açılır ve eski içerik görünmez; Verilen canlı güncelleme gelir, olunca bölmeler yenilenir, beklenen geçiş oynamaz (yalnız kullanıcı ekran değiştirince oynar)
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/ekran.mjs`: yeni `gecis(belge, f)` yardımcısı.
      - `belge.startViewTransition` varsa ve `matchMedia('(prefers-reduced-motion: reduce)')` eşleşmiyorsa `f`'yi onunla sarar, yoksa `f`'yi doğrudan çağırır.
      - Yalnız kullanıcı eylemleri (menü `data-ekran`, Epic seçimi `data-epic`, etki aç/kapat) bunu kullanır. Canlı olay yolu kullanmaz.
      - Sıra sayacı eski geçişin sonucunu atar.
    - `uygulama/ekran/stil.css`:
      - `::view-transition-old(orta)` ve `::view-transition-new(orta)` (aynısı `sag` için) 180 ms solma uygular.
      - `#orta` ve `#sag` `view-transition-name` alır, sol menü sabit kalır.
      - `@media (prefers-reduced-motion: reduce)` animasyonları kapatır.
  - Kapı: `node test/uygulama-gecis-e2e.test.mjs`. Kapıyı planlayıcı yazar.
    - Gerçek Electron kullanılır. `document.startViewTransition` casusla sarılır.
    - `Emulation.setEmulatedMedia` ile `prefers-reduced-motion: reduce` sınanır.
    - Art arda iki tıklamada son ekranın kaldığı denetlenir.
    - Canlı olayda casus sayacının artmadığı denetlenir.
    - Her senaryo `Senaryo N` etiketli.
  - İncele: evet
  - Not: Yürütücü Claude. Epic'in son story'si: `node mdk-incele.mjs 278`.

- [x] 279. Personalar ekranı düzenli görünür
  - Kabul: Verilen Personalar ekranı açık, olunca kartlara bakılır, beklenen her persona çerçeveli ve iç boşluklu ayrı bir kart, kartlar arasında boşluk var; Verilen bir persona kartı, olunca başlık satırına bakılır, beklenen baş harf addan ayrı yuvarlak bir rozet ve sil düğmesi küçük, aynı satırın sağında; Verilen bir persona kartı, olunca yorum alanına bakılır, beklenen yorum kutusu ile gönder düğmesi aynı satırda ve kutu satırın çoğunu kaplar; Verilen koyu ya da açık tema, olunca kart okunur, beklenen alan etiketleri (optimize eder, körlüğü, sorusu) metinden ayrışan soluk renkte
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/stil.css` (sona yeni bölüm, ~40 satır): `.persona-liste` (dikey, aralıklı), `.persona-kart` (`--kenar` renkli 1px kenarlık, radius, 12px dolgu), `.persona-bas` (flex, ortalı, 8px aralık; `.ad` esner, sil sağda), `.avatar` (28px yuvarlak rozet; `persona-a..d` sınıflarına göre zemin rengi), sil `wa-button` küçük (`size="s"` ya da yükseklik ≤ 32px), `.ara-alan span` (`--soluk`, blok/küçük etiket), `.persona-notlar`, `.persona-yorum` (flex; `wa-input` `flex:1`), `.persona-ekle` alanları dikey. Yalnız `--zemin/--bolme/--kenar/--metin/--soluk/--vurgu` jetonları; iki temada çalışır.
    - `uygulama/ekran/persona.mjs:22-44` (gerekirse): sil düğmesine `size="s" appearance="plain"`, gönder düğmesine `size="s"`. `data-*` nitelikleri ve işlev imzaları aynı kalır.
  - Kapı: `node test/uygulama-persona-stil.test.mjs`. Kapıyı planlayıcı yazdı: gerçek Electron'da iki temada kart kenarlığı/dolgu, rozet ölçüsü ve yuvarlaklığı, rozet–ad boşluğu, sil yüksekliği ve yeri, yorum satırı yerleşimi ve etiket rengi ölçülür.
  - Not: Yürütücü Antigravity. Epic 67 sonrası görsel düzeltme; `uygulama-persona` ve `uygulama-ekranlar-wa` yeşil kalmalı.

## Epic 68 — MDK'da bir ürün proje geliştirirken bilişsel yükün az olması, karmaşıklığın az olması gerekiyor.bunu gözetmek için geliştirme aşamasında bu kaygıları gözeten bir yapı kurmamız gerekiyor, bu konu üzerine personları tartıştır.
- Durum: gelistirme
- Tartışma: epic/68
- Onay: evet

- [x] 280. Planda sadelik öngörüsü: seviye hesaplanır ve iş dosyasına yazılır
  - Kabul: Verilen planda sadelik öngörüsü bölümü var, olunca plan onaylanır, beklenen öngörü Epic iş dosyasına kopyalanır ve "Sadelik öngörüsü: orta" gibi tek satırlık seviye yazılır; Verilen öngörüdeki kullanıcıya yeni şeylerin toplamı ikiyi, kod da 300 satırı geçmiyor ve yeni bağımlılık yok, olunca plan onaylanır, beklenen seviye "düşük" olur; Verilen öngörü yeni bağımlılık ya da 800 satırı aşan kod ya da beşten çok yeni kullanıcı öğesi içeriyor, olunca plan onaylanır, beklenen seviye "yüksek" olur ve onay yine de geçer; Verilen seviye yüksek ama sadeleştirme önerisi yazılmamış, olunca plan onaylanmak istenir, beklenen onay reddedilir ve ileti eksik olan öneri satırını söyler; Verilen planda sadelik öngörüsü bölümü hiç yok, olunca plan onaylanmak istenir, beklenen onay reddedilir ve ileti bölümün nasıl yazılacağını söyler
  - Kabul onayı: evet
  - Ne:
    - Yeni `mdk-sadelik.mjs` (~110 satır, saf işlevler, yalnız Node yerleşikleri, içe aktarımda yan etki yok):
      - `ongoruOku(metin)`: `## Sadelik öngörüsü` (2–3 #, büyük/küçük harf duyarsız, `tr`) gövdesini okur.
        - `- Kullanıcıya yeni: ekran A, düğme/karar B, terim C, durum D (…)` satırından sayıları alır.
        - `- Kod: dosya E, satır ~F, yeni dosya G, yeni bağımlılık H` satırından sayıları alır.
        - `- Sadeleştirme: …` satırını okur.
        - `{ kullanici: {ekran, dugme, terim, durum}, kod: {dosya, satir, yeniDosya, bagimlilik}, sadelestirme, govde }` döner.
        - Bölüm yoksa `null` döner, satır bozuksa `{ hata }` döner.
      - `seviye({ kullanici, kod })`:
        - Kullanıcı tarafı: toplam ≤2 düşük, ≤5 orta, üstü yüksek.
        - Kod tarafı: satır ≤300, bağımlılık 0 ve yeni dosya ≤2 ise düşük; satır ≤800 ve bağımlılık ≤1 ise orta; değilse yüksek.
        - Sonuç iki tarafın büyüğüdür; `{ kullanici, kod, genel }` döner.
      - `ongoruSatiri(o)`: `Sadelik öngörüsü: <genel> · kullanıcıya yeni <toplam> · kod ~<satır> satır, +<yeni dosya> dosya, +<bağımlılık> bağımlılık`.
    - `mdk-epic.mjs:239-290` (`plan-onay`):
      - `ongoruOku(planMetni)` sonucu `null` ise `hata`. İleti biçim örneğini verir.
      - Sonuç `hata` taşıyorsa ya da genel seviye yüksekken `sadelestirme` boşsa `hata`.
      - Geçerliyse öngörü `is.md`'ye `## Sadelik öngörüsü` bölümü olarak yazılır (`hazirCozumYaz` kalıbı, `:47-57`). Bölümün ilk satırı `ongoruSatiri` olur.
      - Mevcut çıktıya ikinci satır olarak `ongoruSatiri` basılır. Hazır çözüm akışı değişmez.
  - Kapı: `node test/epic-sadelik-ongoru.test.mjs`. Kapıyı planlayıcı yazar.
    - `test/yardim.mjs` `depo()` ile geçici proje kurulur (`epic-plan-onay.test.mjs` kalıbı).
    - Her senaryo `// Senaryo N` etiketli.
    - Saf `seviye` sınır vakaları sınanır.
    - `mdk-epic.mjs plan-onay` gerçek süreç olarak çağrılır; çıkış kodu, `is.md` içeriği ve PLAN.md'nin değişmediği (ret durumunda) denetlenir.
  - Not: Yürütücü Claude. Var olan `epic-plan-onay.test.mjs` ve `mdk-epic.test.mjs`'deki plan örneklerine planlayıcı, plan commit'inde geçerli bir `## Sadelik öngörüsü` ekler.

- [x] 281. Epic bitince sadelik raporu: öngörü ile gerçek kod karşılaştırılır
  - Kabul: Verilen öngörüsü olan bir Epic'in son story'si geçiyor, olunca story commit'i atılır, beklenen aynı commit'te iş dosyasına sadelik raporu yazılır ve çalışma ağacı temiz kalır; Verilen Epic'in story'leri toplam dosya, satır, yeni dosya ve yeni bağımlılık ekledi, olunca rapor yazılır, beklenen her ölçü "öngörü → gerçek" biçiminde ve gerçek kod seviyesiyle birlikte görünür, test ve kapı dosyaları ile PLAN.md sayılmaz; Verilen kullanıcı tarafı ölçülemiyor, olunca rapor yazılır, beklenen kullanıcıya yeni şeyler "yalnız öngörü" diye işaretli görünür; Verilen Epic'te daha açık story var, olunca bir story geçer, beklenen rapor yazılmaz; Verilen Epic'in öngörüsü yok, olunca son story geçer, beklenen rapor yine yazılır ve öngörü sütunu "yok" görünür; Verilen bir dosya Epic boyunca 500 satırı aştı, olunca rapor yazılır, beklenen o dosya "büyüyen dosya" olarak adıyla anılır; Verilen son story geçti, olunca koşturucu çıktısına bakılır, beklenen raporun tek satırlık özeti basılır
  - Kabul onayı: evet
  - Ne:
    - `mdk-sadelik.mjs`'e eklenir (~120 satır):
      - `kodOlc({ kok, storyler })`: Epic'in bitmiş story'leri için `git log -1 --format=%H --grep "^adım N: "` ile commit bulunur, `git show --numstat --format=` ile ölçülür. Henüz commit'lenmemiş son story için `git diff --cached --numstat` kullanılır.
        - `test/`, `kapi/`, `*.test.*` ve `PLAN.md` dışlanır.
        - Yeni dosya `--diff-filter=A --name-only` ile bulunur.
        - Yeni bağımlılık: herhangi bir `package.json`'da `dependencies` ve `devDependencies`'e eklenen anahtarlardır (önce/sonra `git show` ile).
        - Büyüyen dosya: Epic sonunda 500 satırı aşan ve Epic'te büyüyen dosyadır.
        - `{ dosya, satir, yeniDosya, bagimlilik, buyuyen: [] }` döner.
      - `raporMetni({ ongoru, gercek })`:
        - `## Sadelik raporu` gövdesini üretir. İlk satır `Sadelik raporu: öngörü <s|yok> → gerçek kod <s> · dosya E→e, satır ~F→f, yeni dosya G→g, bağımlılık H→h`.
        - Altında `- Kullanıcıya yeni (yalnız öngörü): …` ve varsa `- Büyüyen dosya: …` satırları yer alır.
      - `epicSonu({ kok, planMetni, n })`: n'nin Epic'ini (`panel/plan.mjs` `parse`) bulur. Epic'te n dışında açık story varsa `null` döner.
        - Varsa `epic/<no>/is.md`'deki öngörüyü okur ve `kodOlc`'u çağırır.
        - `is.md`'de var olan `## Sadelik raporu` bölümünü değiştirir ya da sona ekler.
        - Dosyayı `git add` ile sahneler ve özet satırı döner.
    - `mdk-adim.mjs:342-343` ve `mdk-rol.mjs:154-156`: `git add -A`'dan sonra, commit'ten önce `epicSonu({ kok: '.', planMetni: oku(PLAN), n: N })` çağrılır.
      - Hata fırlatırsa yutulur ve yalnız `UYARI: sadelik raporu yazılamadı: …` basılır; story başarısı etkilenmez.
      - Dönen satır `yaz` ile basılır.
  - Kapı: `node test/sadelik-rapor.test.mjs` (agy yazar).
    - `depo()` ile geçici git deposu kurulur, iki story commit'i (`adım N: …`) ve sahnelenmiş son story bulunur.
    - `epicSonu` doğrudan sınanır.
    - `test/mdk-rol.test.mjs` kalıbındaki sahte kodcuyla `mdk-rol.mjs kodcu <son>` gerçek süreç olarak koşturulur. Commit'teki `is.md` raporu ve `git status --porcelain`'in boş olduğu denetlenir.
    - Her senaryo `// Senaryo N` etiketli.
  - Not: Yürütücü Antigravity.

- [x] 282. Epic ekranında sadelik satırı: öngörü ve sonuç tek bakışta
  - Kabul: Verilen Epic'in iş dosyasında sadelik öngörüsü var, olunca Epic açılır, beklenen sağ bölmede aşamaların altında tek satırlık öngörü ve seviyesi rozetle görünür; Verilen Epic bitti ve sadelik raporu yazıldı, olunca Epic açılır, beklenen aynı yerde "öngörü → gerçek" satırı görünür; Verilen seviye yüksek, olunca satır görünür, beklenen rozet uyarı renginde olur ve yanında sadeleştirme önerisi tek cümle olarak yazar; Verilen iş dosyasında ne öngörü ne rapor var, olunca Epic açılır, beklenen sadelik satırı hiç çizilmez ve boş kutu kalmaz; Verilen açık ya da koyu tema seçili, olunca satıra bakılır, beklenen metin ve rozet iki temada da okunur
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/epic.mjs`:
      - Yeni saf `sadelikSatiriHtml(is)` (~35 satır): `is.md` metninden `## Sadelik raporu` ilk satırını, yoksa `## Sadelik öngörüsü` ilk satırını ve `Sadeleştirme:` satırını okur.
        - Seviye sözcüğüne göre `<wa-badge variant="success|warning|danger">` ile `<p class="sadelik">` döner, yoksa `''` döner.
        - Metin `kac` ile kaçırılır.
      - `epicSagHtml` (`:201-216`) yeni isteğe bağlı `is` parametresini alır ve satırı `asamalar`'dan sonra yerleştirir. Çağıran yer (`uygulama/ekran/ekran.mjs`'de `epicSagHtml(` çağrısı) zaten elindeki iş metnini geçirir.
    - `uygulama/ekran/stil.css`: `.sadelik` kuralı (~6 satır) yalnız var olan `--metin`, `--soluk` ve `--kenar` jetonlarını kullanır.
  - Kapı: `node test/uygulama-epic-sadelik.test.mjs`. Kapıyı planlayıcı yazar.
    - Saf `sadelikSatiriHtml` ve `epicSagHtml` vakaları sınanır: rozet türü, kaçırma, boş durum.
    - Stil dosyasında `.sadelik` kuralının yalnız jeton kullandığı denetlenir.
    - Her senaryo `// Senaryo N` etiketli.
  - İncele: evet
  - Not: Yürütücü Claude. Epic'in son story'si: `node mdk-incele.mjs 282`, sonra uygulamada gerçek ekran görüntüsü alınır (CLAUDE.md UI tuzağı).

## Epic 69 — panoya bir bilgi girerken sınır istiyor, ben böyle bir şey istemiyorum. buradan YZ'ye girebileceğimiz her şeyin girilebilmesini istiyorum.persona tartıştır.
- Durum: gelistirme

- [x] 283. Yapılacak iş sınırsız: başlık ilk satırdan, metnin tamamı ve ekler is.md'ye
  - Kabul: Verilen Pano'dan 5.000 satırlık çok satırlı bir metin gönderilir, olunca iş eklenip Epic'e çevrilir, beklenen PLAN.md'de tek satırlık ve en çok 80 karakterlik `## Epic N — <ilk satır>` başlığı oluşur ve `epic/N/is.md` metnin tamamını eksiksiz içerir; Verilen istekle birlikte iki PNG eki gönderilir, olunca iş eklenir, beklenen dosyalar `yapilacak-ek/<id>/` altına bayt bayt aynı yazılır, `yapilacaklar.json` ile birlikte commit edilir ve `is.md`'nin "Ekler" bölümünde depo köküne göre yollarıyla listelenir; Verilen ek adı `../../etc/passwd` gibi yol içeriyor, olunca kaydedilir, beklenen dosya yalnız `yapilacak-ek/<id>/` içine güvenli bir adla yazılır; Verilen metin boş ama bir ek var, olunca gönderilir, beklenen başlık "Ek: <ilk dosya adı>" olur; Verilen metin de ek de yok, olunca gönderilir, beklenen 400 ve "İstek boş olamaz" hatası döner; Verilen gövde 50 MB'ı aşıyor, olunca gönderilir, beklenen 413 döner ve dosya ya da commit değişmez
  - Kabul onayı: evet
  - Ne:
    - `panel/yapilacak.mjs:19-30`: Eski test dalı (`eskiTest`) kaldırılır.
      - Yeni saf `ozetBaslik(metin)` eklenir: ilk boş olmayan satırı alır, boşlukları teke indirir, 80 karakteri aşarsa kelime sınırında keser ve "…" ekler.
      - `yapilacakEkle(liste, { baslik, not, ekler }, ts)`: başlık ya da ek zorunludur, üst sınır yoktur.
      - Ham metin özetten farklıysa (çok satırlı ya da uzun) metnin tamamı `not`'un başına konur.
      - `ekler` (yol dizisi) öğeye yazılır.
      - Yeni `yapilacakEkYaz(dir, id, ekler)`: `[{ad, veri(base64)}]` → `yapilacak-ek/<id>/<basename, güvenli karakterler, çakışırsa -2>` yazar, depo köküne göre yolları döndürür.
    - `panel/sunucu.mjs:604-688` (`yapilacakAl`):
      - Gövde sınırı 50 MB olur (eski test dalı kaldırılır).
      - `ekle` sırasında önce id hesaplanır, `yapilacakEkYaz` çağrılır, `git add yapilacaklar.json yapilacak-ek/<id>` ile commit edilir.
    - `panel/sunucu.mjs:692-760` (`yapilacakEpicAl`): `is.md`'ye `oge.ekler` varsa `## Ekler` + `- <yol>` satırları eklenir.
    - `mdk-epic.mjs:122-126`: `ac` komutunda `ad` içindeki satır sonları ve art arda boşluklar tek boşluğa indirilir. Böylece PLAN.md başlığı her durumda tek satır kalır.
  - Kapı: `node test/yapilacak-sinirsiz.test.mjs`. Geçici git deposunda `baslat` ile sunucu açar ve şunları doğrular:
    - 5.000 satırlık metinle `ekle` + `yapilacak-epic` sonrası PLAN.md Epic başlığı tek satır ve ≤ 80 karakter olur, `epic/N/is.md` metni bütün içerir.
    - İki base64 PNG eki `yapilacak-ek/<id>/` altında bayt eşit durur, git'te izlenir ve `is.md`'de listelenir.
    - `../` içeren ek adı kök dışına yazılmaz.
    - Yalnız ekli istekte başlık "Ek: …" olur.
    - Boş istek 400 döner.
    - 50 MB üstü gövde 413 döner ve commit sayısı değişmez.
    - `mdk-epic.mjs ac "a\nb" dosya` sonrasında PLAN.md'de `## Epic N — a b` satırı oluşur.

- [x] 284. Karar notları ve persona alanlarında sunucu sınırları kalkar
  - Kabul: Verilen bir Epic'e 20.000 karakterlik çok satırlı bir yorum yazılır, olunca gönderilir, beklenen karar `etki/kararlar.jsonl`'a metnin tamamıyla kaydedilir; Verilen persona "optimize eder" alanına 5.000 karakter ve 100 karakterlik bir ad girilir, olunca takım kaydedilir, beklenen `persona/takim.json` iki alanı da kırpılmadan içerir; Verilen persona adı satır sonu içeriyor, olunca kaydedilir, beklenen ad tek satıra indirilir; Verilen karar gövdesi 5 MB'ı aşıyor, olunca gönderilir, beklenen 413 döner ve kararlar dosyası değişmez
  - Kabul onayı: evet
  - Ne:
    - `panel/karar.mjs:30-39`: 2000 karakter denetimi kaldırılır, `red`/`yorum` için boş metin denetimi kalır.
    - `panel/persona.mjs:4-45`: `AD_EN_COK` ve `METIN_EN_COK` denetimleri kaldırılır. Ad boş olamaz kuralı kalır. Adın satır sonları ve art arda boşlukları tek boşluğa indirilir.
    - `panel/sunucu.mjs:140-160` (`/api/karar` gövdesi 4096 → 5 MB), `panel/sunucu.mjs:260-275` (`/api/persona-takim` 64 KB → 5 MB) ve persona yorum uç noktasının gövde sınırı varsa o da 5 MB olur.
  - Kapı: `node test/not-sinirsiz.test.mjs`. Şunları doğrular:
    - `kararEkle` 20.000 karakterlik çok satırlı metni olduğu gibi yazar.
    - `takimDenetle` 100 karakterlik adı ve 5.000 karakterlik optimize alanını `tamam: true` kabul eder, satır sonlu adı tek satıra indirir.
    - Sunucuda 20 KB'lık `/api/karar` gövdesi 200, 5 MB üstü gövde 413 döner.

- [x] 285. Pano istek kutusu: büyüyen çok satırlı kutu, Enter ile gönderme, dosya/görsel ekleme
  - Kabul: Verilen Pano açık, olunca kutuya bakılır, beklenen çok satırlı ve yazdıkça büyüyen bir metin kutusu görünür ve hiçbir karakter sınırı ya da sayacı yoktur; Verilen kutuya metin yazılmış, olunca Shift+Enter'a basılır, beklenen yeni satır açılır ve gönderilmez; Verilen kutuya metin yazılmış, olunca Enter'a basılır, beklenen istek gönderilir (IME ile yazarken basılan Enter göndermez); Verilen kutuya 3.000 satırlık bir log yapıştırılır, olunca gönderilir, beklenen metin kırpılmadan sunucuya gider; Verilen bir ekran görüntüsü kutuya yapıştırılır ya da sürüklenip bırakılır ya da "Dosya ekle" ile seçilir, olunca ek eklenir, beklenen kutunun altında dosya adıyla kaldırılabilir bir çip görünür ve sürükleme sırasında kutu vurgulanır; Verilen bir çipteki × düğmesine basılır, olunca ek kalkar, beklenen gönderime girmez; Verilen gönderim hata verdi, olunca sonuç döner, beklenen metin ve ekler yerinde kalır; Verilen gönderim başarılı, olunca Epic oluşur, beklenen kutu ve çipler temizlenir
  - Kabul onayı: evet
  - Ne: (Epic 67'nin 275'i bittikten ve 275 kapısındaki `wa-input#istek-metin` beklentisi planlayıcı tarafından gevşetildikten sonra koşar)
    - `uygulama/ekran/pano.mjs:76-125`:
      - `panoHtml`'deki `wa-input#istek-metin` yerine `<wa-textarea id="istek-metin" resize="auto" rows="2">` kullanılır, `maxlength` yoktur.
      - e2e testleri (`test/uygulama-istek-e2e.test.mjs`, `uygulama-terminal-e2e`, `uygulama-oturum-e2e`, `uygulama-wa-e2e`) bozulmamalı: id `istek-metin` kalır, `.value` ile yazılabilir olur, `#istek` formundaki `[type=submit]` "Plan modunda başlat" düğmesi kalır.
      - Altına `<div id="istek-ekler">` çip listesi, gizli `<input type="file" multiple>` ve "Dosya ekle" düğmesi gelir.
      - Saf yardımcılar: `gonderilsinMi(olay)` (Enter ve !shift ve !isComposing), `ekCipleriHtml(ekler)`, `dosyaOku(file)` → `{ad, veri}` (FileReader base64).
      - `istekGonder(baslik, api, ekler = [])`: metin ya da ek zorunludur. `ekler` boş değilse gövdeye `ekler` eklenir; boşsa gövde bugünkü gibi `{ islem, baslik }` kalır.
      - `panoBagla`: keydown, paste (`clipboardData.files`), dragover/dragleave/drop (`.surukleniyor` sınıfı), dosya seçici bağlantıları kurulur.
    - `uygulama/ekran/stil.css`: `.istek` dikey düzene geçer; `#istek-ekler` çipleri ve `.surukleniyor` vurgusu eklenir.
  - Kapı: `node test/uygulama-pano-ek.test.mjs`. Şunları doğrular:
    - `panoHtml` çıktısında `wa-textarea` var ve `maxlength` yok.
    - `gonderilsinMi`: Enter → true; Shift+Enter → false; `isComposing` → false.
    - `istekGonder('', api, [{ad:'a.png',veri:'…'}])` gövdeye `ekler` koyar, `istekGonder('çok\nsatır', api)` gövdeyi `{islem:'ekle', baslik:'çok\nsatır'}` olarak gönderir.
    - Boş metin + boş ek hata döner.
    - `ekCipleriHtml` adları kaçışlı yazar ve her çipte `data-ek-sil` taşır.

- [x] 286. Panel ve Personalar ekranında giriş alanı sınırları kalkar
  - Kabul: Verilen panelin Geliştirme sekmesi açık, olunca "Yeni iş…" kutusuna 1.000 karakterlik çok satırlı metin yazılır, beklenen hiçbir karakter kesilmez ve iş eklenir; Verilen "Yeni iş…" kutusunda metin var, olunca Shift+Enter'a basılır, beklenen yeni satır açılır, Enter'a basılınca form gönderilir; Verilen panelde ya da uygulamada karar/yorum notu yazılır, olunca 5.000 karakter girilir, beklenen tamamı kabul edilir; Verilen Personalar ekranı (uygulama ya da panel) açık, olunca ad, optimize, körlük, soru ve yorum alanlarına uzun metin girilir, beklenen hiçbir alan kesmez
  - Kabul onayı: evet
  - Ne: (Epic 67'nin 277'si bittikten ve 277 kapısındaki persona `maxlength`/`wa-input` beklentisi planlayıcı tarafından gevşetildikten sonra koşar)
    - `panel/ciz.mjs:293-307,365-370,812,831,837,1367`: tüm `maxlength` nitelikleri kaldırılır. "Yeni iş…" başlık alanı `<textarea name="baslik" rows="2" required>` olur.
    - `panel/index.html:636-637,733-745,1609-1625`:
      - `.yapilacak-form` stili başlık textarea'sına uyarlanır.
      - Persona form alanlarındaki `maxlength` kaldırılır.
      - Başlık textarea'sında Enter `form.requestSubmit()` çağırır, Shift+Enter ya da `isComposing` iken yeni satır açar.
    - `uygulama/ekran/persona.mjs:8-40`: `maxlength` nitelikleri kaldırılır.
  - Kapı: `node test/sinirsiz-alanlar.test.mjs`. Şunları doğrular:
    - `yapilacaklarHtml([])` çıktısında `maxlength` yok ve `<textarea name="baslik"` var.
    - Uygulamanın `personaOrta({ personalar: [{ ad: 'A', optimize: 'o' }] })` çıktısında `maxlength` yok.
    - `panel/ciz.mjs`'in persona düzenleme ve karar formu çıktılarında `maxlength` yok.
    - `panel/index.html`'deki persona formunda `maxlength` yok.
  - İncele: evet

- [x] 291. Pano ekleri ve Enter gerçek uygulamaya bağlanır (ekran.mjs)
  - Kabul: Verilen uygulamada Pano açık ve veri yüklenmiş, olunca ekrana bakılır, beklenen istek kutusu çok satırlı `wa-textarea`, altında ek alanı ve "Dosya ekle" düğmesi görünür; Verilen kutuya iki satırlık metin yazılmış, olunca Shift+Enter'a basılır, beklenen gönderim olmaz; Verilen kutuda metin var, olunca Enter'a basılır, beklenen iş gönderilir ve yapılacaklara metnin tamamı (satır sonlarıyla) yazılır; Verilen Pano'ya bir dosya sürüklenip bırakılır ya da yapıştırılır, olunca ek eklenir, beklenen dosya adıyla bir çip görünür; Verilen çipteki × düğmesine basılır, olunca ek kalkar, beklenen çip kaybolur ve gönderime girmez; Verilen bir ek eklenmiş, olunca istek gönderilir, beklenen dosya `yapilacak-ek/<id>/` altına bayt bayt aynı yazılır, başarıdan sonra kutu ve çipler boşalır; Verilen gönderim hata verir, olunca sonuç döner, beklenen metin ve çipler yerinde kalır
  - Kabul onayı: evet
  - Ne:
    - `uygulama/ekran/ekran.mjs:98-108` (`kutuHazirla`): `wa-input` yerine `wa-textarea` tanımını bekler (ikisinden hangisi varsa).
    - `uygulama/ekran/ekran.mjs:174-180` (`panoGoster`): `panoHtml(veri, { ekler: true })` ile çizilir. Böylece veri gelince de ek alanı ve "Dosya ekle" düğmesi görünür.
    - `uygulama/ekran/ekran.mjs:85-95`: ekraniKur içine `istekEkleri` dizisi ve `cizEkler()` gelir. `cizEkler()`, `#istek-ekler` içine `ekCipleriHtml(istekEkleri)` yazar.
    - `uygulama/ekran/ekran.mjs:388-416`, yeni dinleyiciler `orta` üzerinde olay yetkilendirmesiyle kurulur (Pano yeniden çizilince kaybolmasınlar diye):
      - `keydown`: hedef `#istek-metin` ve `gonderilsinMi(olay)` doğruysa `preventDefault` + `form.requestSubmit()`.
      - `paste`: `clipboardData.files` varsa eklenir.
      - `dragover`/`dragleave`/`drop`: `#istek` formunda `.surukleniyor` sınıfı ve `dataTransfer.files` eklenir.
      - `click [data-dosya-ekle]`: formdaki `input[type=file]`'ı açar.
      - `change input[type=file]`: seçilen dosyalar eklenir, değer sıfırlanır.
      - `click [data-ek-sil]`: ilgili ek diziden çıkar ve çipler yeniden çizilir.
      - Ekleme `dosyaOku` (pano.mjs) ile yapılır.
    - `uygulama/ekran/ekran.mjs` submit dinleyicisi: `istekGonder(metin, api, istekEkleri)` çağırır. Başarıda `istekEkleri = []` ve `cizEkler()`, hata durumunda ekler kalır.
    - `uygulama/ekran/pano.mjs` dosyasından `gonderilsinMi`, `ekCipleriHtml` ve `dosyaOku` içe aktarılır. Kullanılmayan `panoBagla` olduğu gibi kalır.
  - Kapı: `node test/uygulama-pano-ek-e2e.test.mjs`. Gerçek Electron'da, uygulama-istek-e2e kapısının kalıbıyla (geçici depo, `MDK_PROJE`, sahte claude/sorgu, uzak hata ayıklama) koşar. Her kabul senaryosu `Senaryo N` (1–7) etiketli assert'lerle sınanır ve şunları doğrular:
    - Veri yüklendikten sonra `#istek-metin` öğesinin `tagName`'i `WA-TEXTAREA`, `#istek-ekler` ve `[data-dosya-ekle]` DOM'da var.
    - `#istek-metin`'e `"ilk satır\nikinci satır"` yazılıp `KeyboardEvent('keydown',{key:'Enter',shiftKey:true,bubbles:true})` gönderildiğinde `yapilacaklar.json` değişmez.
    - `#istek` formuna `new DataTransfer()` ile `new File(['abc'],'a.png')` taşıyan `drop` olayı gönderilince `#istek-ekler` içinde `a.png` çipi görünür; `[data-ek-sil]` tıklanınca kaybolur.
    - Aynı dosya yeniden bırakılıp `keydown` Enter (shift yok) gönderilince geçici deponun `yapilacaklar.json` son öğesinin `not`'u ya da `baslik`'i iki satırı da içerir ve `yapilacak-ek/<id>/a.png` içeriği `abc` olur.
    - Başarıdan sonra `#istek-metin` değeri boş ve `#istek-ekler` çipsizdir.
    - Senaryo 7: geçici depoda `yapilacaklar.json` yerine aynı adlı bir klasör açılarak yazma hatası üretilir. Gönderimden sonra `#istek-metin` değeri ve `#istek-ekler` çipleri yerinde kalır.
    - Konsolda hata yoktur.

## Epic 70 — claudemni yaptığı tesler bilgisayarı kullanılmaz bırakıyor. bunu değiştireceğiz. kişinin normal akışını bozamayız. yapılacaklar  listesine al
- Durum: gelistirme

- [x] 293. Electron test kipi: görünmez, odak çalmayan pencere
  - Kabul: Verilen kullanıcı başka bir uygulamada yazıyor, olunca masaüstü uygulaması `MDK_TEST_GIZLI=1` ile açılıyor, beklenen ekranda pencere görünmez, öndeki uygulama değişmez, Dock'ta simge çıkmaz ve sayfa çizilmeye devam eder (`visibilityState` "visible", rAF çalışır). Verilen değişken verilmemiş, olunca uygulama açılıyor, beklenen bugünkü gibi normal, görünür pencere.
  - Kabul onayı: evet
  - Ne: `uygulama/ana.mjs:1-64`. `MDK_TEST_GIZLI === '1'` ise `whenReady`'den önce `app.setActivationPolicy?.('accessory')` ve `app.dock?.hide()`. `BrowserWindow`'a `show:false, focusable:false, skipTaskbar:true, webPreferences.backgroundThrottling:false` eklenir. `ready-to-show`'da `setOpacity(0)`, `setIgnoreMouseEvents(true)`, `showInactive()`. Değişken yoksa davranış aynı kalır.
  - Kapı: `node test/uygulama-gizli-pencere.test.mjs` (Electron'u `MDK_TEST_GIZLI=1` ile açar. `lsappinfo front` önce ve sonra aynı olmalı. CDP ile `document.visibilityState==='visible'` olmalı ve rAF 1 sn içinde ≥ 5 kez çağrılmalı. macOS dışında ya da Electron ikilisi yoksa atlanır.)
  - Yürütücü: opencode

- [x] 294. Ortak `electronAc()` yardımcısı, Linux gizli kipi ve ilk 7 e2e testinin taşınması
  - Kabul: Verilen e2e testi `electronAc()` ile açılıyor, olunca test macOS'ta ya da Linux'ta (WSLg) koşuyor, beklenen pencere ekranda hiç görünmez, odak çalınmaz, sayfa odak benzetimiyle "odakta" sayılır ve test eskisi gibi yeşil geçer. Verilen Linux'ta `MDK_TEST_GIZLI=1`, olunca uygulama açılıyor, beklenen pencere ekran dışı çizimle (offscreen) açılır, `isVisible()` false olur, sayfada `visibilityState==='visible'` olur ve rAF çalışır. Verilen `MDK_E2E_GORUNUR=1`, olunca aynı test koşuyor, beklenen görünür pencere.
  - Kabul onayı: evet
  - Ne: `uygulama/ana.mjs:22-27` ve pencerenin kurulduğu `BrowserWindow` bloğu. Linux'ta gizli kip `show:false`, `skipTaskbar:true` ve `webPreferences.offscreen:true` kullanır. `setOpacity`, `focusable:false` ve `showInactive` yalnız `darwin`/`win32`'de uygulanır, çünkü `focusable:false` Linux'ta pencereyi her şeyin üstüne sabitler. Gizli kipte ana süreç stdout'a bir kez `MDK_GIZLI offscreen=<bool> gorunur=<bool>` basar. `test/yardim.mjs:89-91` arasına `electronAc({ proje, env, kullanici })` eklenir:
    - Platforma göre ikiliyi seçer: `Electron.app/.../MacOS/Electron` ya da `dist/electron`. İkili yoksa `null` döner, test atlar.
    - Linux'ta `--no-sandbox` ekler.
    - `MDK_E2E_GORUNUR!=='1'` ise `MDK_TEST_GIZLI=1` verir.
    - Port seçer, spawn eder, sayfayı bulur, `Runtime/Log.enable` ve `Emulation.setFocusEmulationEnabled({enabled:true})` çağırır, `:defined` bekler.
    - `{ c, gonder, degerlendir, bekle, hatalar, kapat, cikti }` döner.

    `test/uygulama-gizli-pencere.test.mjs` Linux dalı kazanır. Orada `lsappinfo` yerine stdout'taki `MDK_GIZLI offscreen=true gorunur=false` ile `visibilityState` ve rAF ≥ 5/sn denetlenir. Taşınacak testler: `test/uygulama-ekran-e2e`, `uygulama-istek-e2e`, `uygulama-oturum-e2e`, `uygulama-terminal-e2e`, `uygulama-gecis-e2e`, `uygulama-pano-wa`, `uygulama-wa-e2e` (`.test.mjs`). Platform atlaması `darwin`'e değil ikilinin varlığına bağlanır.
  - Kapı: `node -e "const fs=require('fs'),{spawnSync}=require('child_process');const L=['gizli-pencere','ekran-e2e','istek-e2e','oturum-e2e','terminal-e2e','gecis-e2e','pano-wa','wa-e2e'];for(const f of L.slice(1))if(/spawn\(ELECTRON/.test(fs.readFileSync('test/uygulama-'+f+'.test.mjs','utf8')))throw new Error('taşınmadı: '+f);for(const f of L){const r=spawnSync(process.execPath,['test/uygulama-'+f+'.test.mjs'],{encoding:'utf8',timeout:300000});const o=(r.stdout||'')+(r.stderr||'');if(r.status!==0)throw new Error(f+' kırmızı\n'+o.slice(-2000));if(/atlandı/.test(o))throw new Error(f+' atlandı: bu makinede ikili var, koşmalı')}"`
  - Yürütücü: claude

- [x] 295. Kalan 8 Electron testinin taşınması
  - Kabul: Verilen test klasöründe Electron açan testler, olunca hepsi koşuyor, beklenen `uygulama-gizli-pencere` dışında hiçbiri `spawn(ELECTRON` kullanmaz, hepsi gizli kipte açılır, bu makinede atlanmaz ve yeşil geçer.
  - Kabul onayı: evet
  - Ne: `test/uygulama-epic-wa-e2e`, `uygulama-epic-karar`, `uygulama-etki-iframe`, `uygulama-modeller`, `uygulama-persona-stil`, `uygulama-kosu-ekran`, `uygulama-persona`, `uygulama-pano-ek-e2e` (`.test.mjs`) içindeki açılış kodu `electronAc()` ile değiştirilir.
  - Kapı: `node -e "const fs=require('fs'),{spawnSync}=require('child_process');const k=fs.readdirSync('test').filter(f=>f.endsWith('.test.mjs')&&f!=='uygulama-gizli-pencere.test.mjs'&&/spawn\(ELECTRON/.test(fs.readFileSync('test/'+f,'utf8')));if(k.length)throw new Error('taşınmadı: '+k);for(const f of ['epic-wa-e2e','epic-karar','etki-iframe','modeller','persona-stil','kosu-ekran','persona','pano-ek-e2e']){const r=spawnSync(process.execPath,['test/uygulama-'+f+'.test.mjs'],{encoding:'utf8',timeout:300000});const o=(r.stdout||'')+(r.stderr||'');if(r.status!==0)throw new Error(f+' kırmızı\n'+o.slice(-2000));if(/atlandı/.test(o))throw new Error(f+' atlandı')}"`
  - Bağlı: 294
  - Yürütücü: claude

- [x] 296. Hızlı regresyonda Electron testleri yalnız ilgili story'de
  - Kabul: Verilen story'nin `Ne:` yolları `uygulama/`'ya dokunmuyor, olunca hızlı regresyon koşuyor, beklenen Electron testleri (`uygulama-gizli-pencere` dahil) "atlandı (e2e, ilgisiz)" diye geçilir ve hiç pencere açılmaz. Verilen yollar `uygulama/`'ya dokunuyor ya da tam koşu, olunca regresyon koşuyor, beklenen Electron testleri sıralı grupta (aynı anda tek pencere) koşar.
  - Kabul onayı: evet
  - Ne: `test/hepsi.mjs:26-55`. İçeriği `electronAc` ya da `spawn(ELECTRON` geçen test dosyaları E2E sayılır. `HEPSI_HIZLI=1` iken `HEPSI_YOLLAR` (virgüllü) içinde `uygulama/` yoksa E2E testleri atlanır. E2E her zaman SIRALI gruba konur.
  - Kapı: `node test/hepsi-e2e-sec.test.mjs` (geçici depoda iki sahte E2E testi bulunur, biri `electronAc` biri `spawn(ELECTRON` içerir. Bir de normal test vardır. Önce `HEPSI_HIZLI=1 HEPSI_YOLLAR=panel/x.mjs` ile koşulur: iki E2E de atlanmalı, normal test koşmalı. Sonra `HEPSI_YOLLAR=uygulama/ana.mjs` ile koşulur: ikisi de koşmalı.)
  - Yürütücü: claude

- [x] 297. Koşturucu, story'nin yollarını regresyona iletir
  - Kabul: Verilen story `Ne:` satırında `uygulama/ana.mjs:1-64` var, olunca `mdk-adim` ya da `mdk-isci` hızlı regresyonu başlatıyor, beklenen `HEPSI_YOLLAR=uygulama/ana.mjs` ortamda verilir. Verilen `Ne:` yolu yok, olunca regresyon başlıyor, beklenen `HEPSI_YOLLAR` boş kalır ve E2E atlanır.
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:11` ve `mdk-adim.mjs:137-144`, `mdk-isci.mjs:110-120`. Yollar `mdk-bagimsiz.mjs:42` `storyDosyalari(blok).dosyalar` ile çıkarılır, virgülle birleştirilir ve `temizOrtam({ HEPSI_HIZLI:'1', HEPSI_YOLLAR })` ile verilir. Yol yoksa `HEPSI_YOLLAR: ''` verilir, dışarıdan gelen değer ezilir. mdk-adim donmuş kopyadan koştuğu için `mdk-bagimsiz.mjs` `MODULLER` listesine (`mdk-adim.mjs:11`) eklenir. mdk-isci'de de aynı değer worktree regresyonuna verilir.
  - Kapı: `node test/hepsi-yollar.test.mjs` (sahte `test/hepsi.mjs` aldığı `HEPSI_YOLLAR`'ı dosyaya yazar. `mdk-adim` sahte opencode ile koşulur ve yazılan değer beklenen yol olmalı.)
  - Bağlı: 296
  - Yürütücü: opencode

## Epic 71 — gerçek performans testi yaacağız. kodu bir yerde 2. branch yapacağız. bütük bir özelliği MDK'da yapacağız, bir başka yerde tüm özellikiği tek chat'e story'siz vereceğiz.
- Durum: analiz

## Epic 72 — burada işlerin paralel gitmesini yapamıyoruz. bunu düzeltmek istiyorum. sistem paralel işlere izin verecek şekilde olmalı. buna göre kod yazmalı
- Durum: gelistirme

- [x] 287. Bağımsızlık hesabı: hangi story'ler aynı anda koşabilir
  - Kabul: Farklı dosyalara dokunan story'ler aynı anda başlatılabilir sayılır; aynı dosyaya dokunanlar numara sırasıyla bekler; dosyası belli olmayan ya da ortak dosyaya (PLAN.md, test/hepsi.mjs, package.json) dokunan story tek başına koşar; aynı anda koşu sayısı plandaki farklı model sayısını geçmez
  - Kabul onayı: evet
  - Ne: Yeni `mdk-bagimsiz.mjs:1-120`. Şu dışa aktarımları yazar:
    - `storyDosyalari(blok)`: `- Ne:` satırındaki dosya yollarını (`yol:bas-bit`, ters tırnaklı ya da çıplak; satır aralığı atılır) ve `- Bağlı: N, M` numaralarını `{ dosyalar: [...], bagli: [...], tekil: bool }` olarak döner. Yol yoksa ya da yollardan biri `PLAN.md`, `test/hepsi.mjs` veya `package.json` ise `tekil: true`.
    - `baslatilabilir(plan, sira, calisanlar, tavan)`: sıradaki numaralardan şimdi başlatılabilecekleri sırayla döner. Kurallar: tavan dolmuşsa boş liste; tekil story yalnız hiçbir koşu yokken ve sıranın başındaysa başlar. Bir story; dosyası koşan bir story'yle ya da sırada kendinden önce gelen bir story'yle çakışıyorsa, `bagli` numaralarından biri sırada ya da koşuyorsa veya kendinden önce tekil bir story bekliyorsa başlamaz.
    - `paralelTavan(plan)`: `Görev kod` ∪ `Görev eskale` içindeki farklı model sayısı, yoksa `Modeller:` satırı, en az 1.
    - `adimBlogu` ve `planSatiri` `mdk-ortak.mjs`'den kullanılır. Yan etki yoktur.
  - Kapı: `node test/mdk-bagimsiz.test.mjs` — geçici PLAN metniyle: (a) `Ne:` içinde `a.mjs:1-50` ve `` `b.mjs:10-20` `` olan iki story birlikte başlatılabilir; (b) ikisi de `a.mjs` içeriyorsa yalnız küçük numaralı başlar; (c) `Ne:` içinde yol olmayan ya da `PLAN.md` içeren story, koşan biri varken başlamaz, kimse koşmuyorsa başlar; (d) `- Bağlı: 287` olan 288, 287 koşarken başlamaz; (e) `Görev kod: m1, m2` + `Görev eskale: m2, m3` için `paralelTavan` 3; tavan 1 iken iki bağımsız story'den yalnız biri döner.

- [x] 288. İşçi: story kendi kopyasında koşar, ana kopyaya dokunmadan birleşir
  - Kabul: Bir story ana kopyadan ayrı bir çalışma kopyasında geliştirilir; geçince ana dala alınır ve planda bitti işaretlenir; ana kopyada commit edilmemiş iş varsa ona hiç dokunulmaz, story "birleştirmeye hazır" olarak bekler ve sonra tek komutla alınabilir; aynı anda iki birleştirme olmaz
  - Kabul onayı: evet
  - Ne: Yeni `mdk-isci.mjs:1-200`. Kullanım: `node mdk-isci.mjs <no>` ve `node mdk-isci.mjs birlestir`.
    - (1) `.mdk-log/wt/isci-<no>` yolunda ana HEAD'den `mdk/<no>` dalıyla worktree açar (`git worktree add -B`). Ana kopyada varsa `node_modules`, `uygulama/node_modules` ve `graphify-out` için worktree'de sembolik bağ kurar.
    - (2) Worktree'de `process.env.MDK_ADIM_BETIGI || <bu dizin>/mdk-adim.mjs` betiğini `<no>` ile koşturur. Ortam: `MDK_PLAN_DOKUNMA=1`, `MDK_METRIK=<ana>/metrikler.jsonl`, `MDK_DURUM=<ana>/.mdk-log/durum/<no>.json`; `MDK_DONMUS` silinir. Çıktı `.mdk-log/isci-<no>.log` dosyasına gider. Çıkış 0 değilse worktree'yi silip aynı kodla çıkar; dal kalır.
    - (3) Çıkış 0 ise `mdk-ortak.mjs` içindeki `kilitAl(process.env.MDK_KILIT || ~/.cache/mdk, 'birlestir')` kilidini alır (alamazsa 1 sn aralıkla 120 sn bekler, sonra çıkış 8). Dalı o anki ana HEAD'e rebase eder; çakışmada rebase'i iptal eder, dal kalır, çıkış 9. Ana HEAD story'nin taban commit'inden ilerlemişse worktree'de `HEPSI_HIZLI=1 node test/hepsi.mjs` koşar; kırmızıysa çıkış 4.
    - (4) Ana kopyada şunlara bakar: staged değişiklik, dalın değiştirdiği dosyalardan kirli olan, kirli `PLAN.md`. Biri varsa `{no, dal, ts}` kaydını `.mdk-log/birlesim-bekliyor.json`'a ekler ve çıkış 10 verir. Yoksa dal commit'lerini `git cherry-pick` ile alır, `PLAN.md`'de `- [ ] <no>.` satırını `- [x]` yapar ve `git commit -m "adım <no>: [x] işaretlendi (paralel)" -- PLAN.md` ile commit eder. Sonra worktree'yi siler, kilidi bırakır, çıkış 0.
    - `birlestir` alt komutu bekleyen kayıtlar için (3)-(4)'ü yeniden dener.
    - Dosyanın başında çıkış kodları yazar: 0 alındı · 2/4/5/6/8 mdk-adim'den · 9 çakışma · 10 birleştirmeye hazır.
  - Kapı: `node test/mdk-isci.test.mjs` — geçici git deposunda: PLAN.md'de `- [ ] 7.` var. `MDK_ADIM_BETIGI` olarak verilen sahte betik `yeni.txt` yazıp commit eder ve 0 döner; `MDK_KILIT` geçici dizindir. (a) Temiz ana kopyada çıkış 0, `yeni.txt` ana dalda, PLAN'da `- [x] 7.`, `.mdk-log/wt/isci-7` yok. (b) Ana kopyada `yeni.txt` önceden kirli (izlenmeyen) ise çıkış 10; ana kopyadaki tüm dosyalar ve PLAN.md bayt bayt aynı; `mdk/7` dalı var; `.mdk-log/birlesim-bekliyor.json` 7'yi içeriyor. Kirli dosya silinip `birlestir` koşunca çıkış 0 ve `yeni.txt` ana dalda. (c) İlgisiz `not.txt` kirliyken çıkış 0, `not.txt` içeriği değişmemiş. (d) Sahte betik 2 dönerse çıkış 2, ana dal HEAD'i değişmemiş.

- [x] 289. Zamanlayıcı: uygulama bağımsız story'leri ve Epic'leri aynı anda koşturur
  - Kabul: "Epic'i koştur" denince birbirinden bağımsız story'ler aynı anda başlar; bir Epic koşarken başka bir Epic'in bağımsız story'si beklemeden başlar; aynı dosyaya dokunan story'ler sırayla koşar; kota dolunca yeni koşu başlamaz, kalanlar açılış saatini bekler; "Durdur" bütün koşuları durdurur; dosyası belli olmayan story'ler eskisi gibi tek tek koşar
  - Kabul onayı: evet
  - Ne: `uygulama/kosu.mjs:1-246`.
    - `calisan` → `calisanlar` (Map no→bağlam). `durum()` `calisan` alanını ilk koşan story ya da `null` olarak korur, `calisanlar: [...]` ekler.
    - `siradakiniBaslat` döngüye döner: PLAN.md'yi okur, `mdk-bagimsiz.mjs`'den `baslatilabilir(plan, sira, calisanlar, paralelTavan(plan))` ile seçilen her story'yi başlatır. Tekil olmayan story `isciBetigi` (yeni parametre, varsayılan `join(mdkKok, 'mdk-isci.mjs')`) ile, tekil story eskisi gibi `adimBetigi` ile koşar; ikisinde de `cwd: kok`.
    - Çıkış kodlarına göre: 0 ve 10 başarı (`son` kaydı, sonra yeniden `siradakiniBaslat`). 8 ve başka bir koşu sürüyorsa story sıranın başına döner. 6 ise yeni başlatma durur; koşanlar bitince kalan sıra ve 6 veren story `beklemeKur` ile beklemeye geçer. Başka hata: sıra temizlenir, koşanlar sürer, `durdu` olayı gönderilir.
    - `durdur` her çocuğu `mdk-ortak.mjs` içindeki `agacOldur(pid, 'SIGTERM')` ile öldürür ve hepsinin kapanmasını bekler. `acilisHesapla` `durum.json` ile `.mdk-log/durum/*.json` içindeki en geç `acilis`'i alır.
    - `CIKIS_SOZLUGU`'na `9: 'ana dala alınırken çakıştı'` ve `10: 'birleştirmeye hazır (ana kopyada commit edilmemiş iş var)'` eklenir.
  - Kapı: `node test/uygulama-kosu-paralel.test.mjs && node test/uygulama-kosu.test.mjs`. Yeni testte enjekte `spawn`, sahte `isciBetigi`/`adimBetigi` (`.basladi-<no>` yazar, `.sal-<no>` dosyasını bekler, eşzamanlı sayıyı `.eszamanli.log`'a ekler) ve PLAN'da `Görev kod: m1, m2` var. (a) `Ne:` içinde `a.mjs:1-5` ve `b.mjs:1-5` olan 91 ile 92 için `kostur([91,92])`: `.sal` yazılmadan ikisinin de `.basladi`'sı oluşur, `durum().calisanlar` ikisini içerir, eşzamanlı en çok 2. (b) İkisi de `a.mjs` ise 92, 91 bitene kadar başlamaz. (c) 91 koşarken `kostur([93])` (farklı Epic, `c.mjs`) 93'ü hemen başlatır. (d) 91 kod 6 dönerken 92 koşuyorsa yeni story başlamaz; 92 bitince `durum().bekleyen.nolar` 91'i içerir. (e) `durdur()` sonrası `calisanlar` boş, `calisan` null. Eski test (`Ne:` yolu yok, sıralı) değişmeden yeşil kalır.

- [x] 290. Ekran: aynı anda koşan story'ler ve birleştirmeyi bekleyenler görünür
  - Kabul: Aynı anda koşan her story'nin kartında "koşuyor" ve kendi modeli, denemesi görünür; durum çubuğu kaç story'nin koştuğunu ve kaçının birleştirmeyi beklediğini söyler
  - Kabul onayı: evet
  - Ne: `panel/durum.mjs:40-60`: `durum.json`'a ek olarak `.mdk-log/durum/*.json` dosyalarını okuyup `sonuc.simdiler = [...]` verir (bozuk dosya atlanır). `uygulama/ekran/epic.mjs:150-175`: `kosuyor`/`canliSatir` önce `kosu.calisanlar` ve `simdiler` içinden story'nin kendi kaydına bakar, yoksa eski `simdi`'ye düşer. `uygulama/ekran/durum-cubugu.mjs:38-73`: `kosu.calisanlar.length > 1` ise `{ metin: 'N story koşuyor', tur: 'normal' }`, `kosu.son` içinde kod 10 olanlar varsa `{ metin: 'M story birleştirmeye hazır', tur: 'uyari' }` ekler.
  - Kapı: `node test/uygulama-kosu-paralel-ekran.test.mjs` — (a) `storyHtml` 287 ve 288 için `kosu = { calisanlar: [287, 288], simdiler: [{adim:287, model:'m1', deneme:1, durum:'kosuyor'}, {adim:288, model:'m2', deneme:1, durum:'kosuyor'}] }` ile ikisinde de "koşuyor" ve kendi modelini basar; (b) `cubukVerisi(null, null, null, { calisanlar: [1,2], son: { 3: { kod: 10 } } })` "2 story koşuyor" ve "1 story birleştirmeye hazır" içerir; (c) geçici dizinde `.mdk-log/durum/5.json` olan `panel/durum.mjs` görüntüsü `simdiler` içinde `adim: 5` verir.
  - İncele: evet

- [x] 292. Başarısız deneme başkalarının commit'lerini silmez
  - Kabul: Ana kopyada koşan bir story'nin denemesi başarısız olunca yalnız o denemenin yaptığı değişiklikler geri alınır; koşu sürerken başka bir oturumun attığı commit'ler yerinde kalır ve koşturucu bunu bir uyarıyla söyler; geçmiş beklenmedik biçimde değiştiyse koşturucu hiçbir şeyi silmeden durur; hiç kimse commit atmadıysa davranış eskisiyle aynıdır
  - Kabul onayı: evet
  - Ne:
    - `mdk-ortak.mjs:385-395`: `temizGeriAl`'ın yanına `denemeyiGeriAl(kok, cp)` eklenir; `{ ok, cp, uyari }` döner. HEAD hâlâ `cp` ise eskisi gibi `reset --hard cp` + `clean -fdq` (`.mdk-log`, `durum.json`, `metrikler.jsonl`, `hakem.jsonl` hariç); dönen `cp` aynı. HEAD `cp`'den ilerlemiş ve `cp` HEAD'in atası ise (`git merge-base --is-ancestor cp HEAD`) yalnız çalışma kopyası HEAD'e döndürülür (`reset --hard HEAD` + aynı `clean`); dönen `cp` yeni HEAD, `uyari` "koşu sırasında ana dala N commit geldi; onlara dokunulmadı". `cp` HEAD'in atası değilse hiçbir git komutu çalıştırılmaz, `{ ok: false }` döner.
    - `mdk-adim.mjs:115-116`: `sifirla` `denemeyiGeriAl(process.cwd(), CP)` kullanır; `ok` ise `CP` dönen değere güncellenir ve `uyari` varsa yazılır; `ok` değilse "geçmiş beklenmedik biçimde değişti; geri alma yapılmadı" yazıp çıkış 4.
    - `mdk-rol.mjs:119-150`: başarısızlıktaki `reset --hard CP` + `clean` aynı fonksiyonla değiştirilir (ok değilse aynı ileti, çıkış 4).
  - Kapı: `node test/denemeyi-geri-al.test.mjs` — geçici git deposunda `mdk-ortak.mjs`'ten `denemeyiGeriAl` ile: (a) HEAD = cp, izlenen dosya değiştirilmiş ve izlenmeyen `yeni.txt` eklenmiş, `.mdk-log/x.log` var → çağrıdan sonra izlenen dosya commit'teki hâlinde, `yeni.txt` yok, `.mdk-log/x.log` duruyor, `ok: true`, dönen cp aynı. (b) cp alındıktan sonra başka bir commit (`baska.txt`) atılmış ve izlenen bir dosya kirli → çağrıdan sonra HEAD o commit, `baska.txt` diskte, kirli dosya HEAD hâline dönmüş, `ok: true`, dönen cp yeni HEAD, `uyari` boş değil. (c) cp'den ayrılan bir dala `git checkout -B` ile geçilmiş (cp HEAD'in atası değil) ve bir dosya kirli → `ok: false`, kirli dosyanın içeriği değişmemiş, HEAD değişmemiş. (d) Davranış: `mdk-rol.mjs` ve `mdk-adim.mjs` içinde artık `'reset', '-q', '--hard', CP` geçmez.

## Epic 73 — UI'ın değiştirilmesi. bu konuyu derinlemesine araştıracağız. Eski panelde kurduğumuz yapıp artık kullanımıyoruz. bunu güncel ile değiştirmemiz lazım.
- Durum: gelistirme

- [x] 346. Plan taslağı yakalanır ve yapılandırılmış olarak sunulur
  - Kabul: Verilen Claude plan modunda `ExitPlanMode` çağırır, olunca PreToolUse kancası çalışır, beklenen plan metni `epic/<no>/plan-taslak.md`'ye yazılır ve PLAN.md değişmez; Verilen `plan-taslak.md` var, olunca `/api/epic?no=` istenir, beklenen yanıtta `taslak.yapi` içinde bağlam, hazır çözüm, senaryolar ve story'ler (her story'de no, başlık, Verilen/olunca/beklenen'e ayrılmış kabul, ne, kapı) gelir; Verilen story'de Kapı eksik, olunca yapı çıkarılır, beklenen `uyarilar` içinde "story N: Kapı eksik" bulunur; Verilen plan onaylanmış ve `plan.md` var, olunca `/api/epic` istenir, beklenen aynı biçimde `onayli.yapi` gelir
  - Kabul onayı: evet
  - Ne: `panel/plan-yapi.mjs` (yeni), `mdk-plan-kanca.mjs`, `uygulama/terminal.mjs:55-66`, `panel/sunucu.mjs:1254-1316`.
    - `planYapisi(metin)` saf olmalı. `mdk-plan-onay.mjs` `planStoryleri`/`hazirCozumBolumu` ve `mdk-senaryo.mjs` `senaryolar` yeniden kullanılır; Verilen/olunca/beklenen ayrımı ek yapılır.
    - `mdk-plan-kanca.mjs --taslak <epic>` kipi plan-onay çağırmaz, yalnız dosya yazar.
    - `kancaAyarYaz` PreToolUse girdisi ekler.
    - `.gitignore`'a `epic/*/plan-taslak.md` eklenir.
    - Önce gerçek bir oturumla PreToolUse girdisinde planın nerede geldiği ölçülür (`tool_input.plan` / `planFilePath` / transkript).
  - Kapı: `node test/plan-yapi.test.mjs`

- [x] 347. Epic ekranında aşama şeridi ve plan kartları
  - Kabul: Verilen taslak yapısı var ve onay yok, olunca Epic açılır, beklenen sağ bölmenin üstünde dokuz aşamalı şerit görünür ve "Onay" aşaması "bekliyor" işaretlidir; Verilen taslakta 3 senaryo var, olunca bakılır, beklenen her biri "Verilen / olunca / beklenen" satırlı ayrı kart olarak görünür; Verilen story'nin Kapı'sı var, olunca story kartındaki "teknik ayrıntı" açılır, beklenen kapı komutu ve Ne yolları görünür; Verilen yapıda uyarı var, olunca bakılır, beklenen uyarı kutusu story'lerin üstünde görünür; Verilen tartışma ve etki yok, olunca bakılır, beklenen o aşamalar "atlandı" diye soluk görünür; Verilen açık ya da koyu tema, olunca bakılır, beklenen iki temada da okunur
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/plan-gorunum.mjs` (yeni), `uygulama/ekran/stil.css`.
    - Saf `asamaSeridiHtml(epik, yapi)` ve `planKartlariHtml(yapi)`.
    - Balon görünümü `panel/ciz.mjs:665` `epicBalon` kalıbından taşınır: `tartismaHtml(tartisma)`.
    - Yalnız var olan jetonlar ve `wa-*` bileşenleri kullanılır.
  - Kapı: `node test/uygulama-plan-gorunum.test.mjs`

- [x] 348. Plan görünümü Epic ekranına bağlanır, canlı yenilenir; epikler hatası düzelir
  - Kabul: Verilen Claude terminalde plan yazıp ExitPlanMode çağırdı, olunca `plan-taslak.md` oluşur, beklenen sağ bölme sayfa yenilenmeden plan kartlarını ve "Plan hazır: terminalde onayla" çağrısını gösterir; Verilen plan onaylandı, olunca story'ler PLAN.md'ye yazılır, beklenen şeritte Onay tamam, Koşu etkin olur ve onaylanan plan kartları "Onaylanan plan" başlığıyla açılır-kapanır kalır; Verilen Epic'in kararı alındı, olunca Epic açılır, beklenen karar durumu görünür (`epikler` okunur); Verilen Epic'te tartışma var, olunca açılır, beklenen balonlar Tartışma aşamasında görünür; Verilen yeni Epic başlatılır, olunca planlayıcı istemi gönderilir, beklenen istem planda sabit başlıklar ister (`## Bağlam`, `## Senaryolar`, `## Story'ler`, `## Hazır çözüm`, `## Sadelik öngörüsü`)
  - Kabul onayı: evet
  - Ne: `uygulama/ekran/epic.mjs:49-68` ve `:246-262`, `uygulama/ekran/ekran.mjs:44-48` ve `:238-243`, `panel/sunucu.mjs:28` ve `:105-125`.
    - `epicVerisi` `durum.epikler` okur (eski `epicler` yedek kalabilir).
    - `epicSagHtml`'e isteğe bağlı yeni parametre `plan = { taslak, onayli, tartisma }` eklenir; mevcut çağrılar bozulmaz.
      - Şerit: `plan-gorunum.mjs` `asamaSeridiHtml(epik, yapi)`. `epik.onay` onaylı yapı varsa true; `yapi.tartisma` tartışmada tur varsa true.
      - Onaylı yapı yoksa taslak kartları (`planKartlariHtml`) ve "Plan hazır: terminalde onayla ya da geri bildirim yaz." satırı.
      - Onaylı yapı varsa kartlar `<wa-details summary="Onaylanan plan">` içinde; "terminalde onayla" yazılmaz.
      - Tartışma varsa `tartismaHtml(tartisma)`.
    - `ekran.mjs` `epicGoster` `/api/epic` yanıtından `taslak?.yapi`, `onayli?.yapi`, `tartisma`'yı `epicSagHtml`'e geçirir.
    - `ilkIstem` planda sabit başlıkları ister: `## Bağlam`, `## Senaryolar`, `## Story'ler`, `## Hazır çözüm`, `## Sadelik öngörüsü`.
    - `storyHtml` değişmez: Kabul cümleleri ham kalır (`test/uygulama-ekran.test.mjs` cümleyi bütün arar).
    - Sunucu `epic/` dizinini de izler (`etkiIzle` kalıbı, `recursive: true`): `epic/<no>/plan-taslak.md` değişince `planla()` çağrılır, SSE olayı gider.
  - Kapı: `node test/uygulama-epic-plan-bagla.test.mjs`
  - İncele: evet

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

- [ ] 331. Tek birleştirme yolu: CLI ve Epic dağıtıcı da işçinin birleştiricisini kullanır
  - Kabul: Verilen `mdk-paralel` iki bağımsız story koşturur, olunca geçerler, beklenen ana dala `mdk-isci` ile aynı kurallarla (kilit, kirli ana kopyaya dokunmama, çıkış 10) alınırlar; Verilen `mdk-dagit birlestir`, olunca çalışır, beklenen aynı birleştirici ve kilit kullanılır; Verilen yok sayılan bağımlılık listesi, olunca kaynak taranır, beklenen tek yerde (`.mdk/bagla.json`, yoksa varsayılan) tanımlı olur
  - Kabul onayı: evet
  - Ne: `mdk-isci.mjs:12-140`, `mdk-paralel.mjs:34-99`, `mdk-dagit.mjs:137-191`.
    - `mdk-isci.mjs`: `birlestirDeneme` ve `BAGLAR` dışa aktarılır.
    - `mdk-paralel.mjs` kendi worktree/birleştirme mantığı yerine `mdk-isci.mjs`'i çağırır.
    - `mdk-dagit.mjs` `birlestirIc` ortak kilidi kullanır.
  - Kapı: `node test/tek-birlestirici.test.mjs`
  - Bağlı: 330

- [ ] 332. Ana kopyada koşu yok: doğrudan çağrılan koşturucu da worktree'ye geçer
  - Kabul: Verilen ana kopyada `node mdk-adim.mjs N`, olunca çalışır, beklenen story `mdk-isci` yoluyla worktree'de koşar ve ana kopyadaki commit edilmemiş başka iş değişmez; Verilen worktree içinden çağrı (`MDK_PLAN_DOKUNMA=1`), olunca çalışır, beklenen yönlendirme olmaz; Verilen `MDK_ANA_KOPYA=1`, olunca çalışır, beklenen eski davranış sürer
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:100-125`, `mdk-rol.mjs:100-120`.
    - Giriş kontrolü ~20 satır: ana kopyada ve `MDK_PLAN_DOKUNMA` yoksa `mdk-isci.mjs <no>`'ya devreder, onun çıkış koduyla çıkar.
  - Kapı: `node test/ana-kopya-kosu-yok.test.mjs`
  - Bağlı: 331

- [ ] 333. Koşu kaydı ve uzlaştırıcı: yarıda kalan koşu bulunur ve toparlanır
  - Kabul: Verilen koşan story, olunca `.mdk-log/kosu/<no>.json` okunur, beklenen aşama, pid, worktree, dal ve son nabız görünür; Verilen süreci ölmüş bir koşu kaydı, olunca uzlaştırıcı çalışır, beklenen worktree silinir, "yarıda kaldı" olayı yazılır ve story yeniden "bekliyor" olur; Verilen yaşayan koşu, olunca uzlaştırıcı çalışır, beklenen dokunulmaz; Verilen uygulama açılır, olunca koşu yöneticisi başlar, beklenen uzlaştırıcı bir kez çalışır
  - Kabul onayı: evet
  - Ne: Yeni `mdk-uzlas.mjs:1-120`, `mdk-isci.mjs:99-180`, `uygulama/kosu.mjs:82-130`.
    - `uzlastir(kok)`.
    - İşçi kayıt dosyasını açar, nabız yazar, işi bitince siler.
    - Koşu yöneticisi açılışta `uzlastir`'ı çağırır.
  - Kapı: `node test/mdk-uzlas.test.mjs`
  - Bağlı: 331

- [ ] 334. Bağımsızlık hesabına kapı dosyaları da girer
  - Kabul: Verilen iki story farklı kod ama aynı test dosyasına dokunuyor, olunca başlatılabilirlik hesaplanır, beklenen yalnız küçük numaralı başlar; Verilen kapısı `node -e` olan story, olunca hesaplanır, beklenen kapı yolu eklenmez; Verilen kapı `test/hepsi.mjs` içeriyor, olunca hesaplanır, beklenen story tekil olur; Verilen `- Ne:` satırının altındaki girintili satırlarda dosya yolu var, olunca hesaplanır, beklenen o yollar da sayılır
  - Kabul onayı: evet
  - Ne: `mdk-bagimsiz.mjs:42-62`.
    - `storyDosyalari`: `- Kapı:` içindeki `node <yol>` yolları ve `- Ne:` altındaki girintili satırlardaki yollar da `dosyalar`'a eklenir.
  - Kapı: `node test/bagimsiz-kapi.test.mjs`

- [ ] 335. Görev sözleşmesi: YZ çağrısı şemalı, bütçeli ve yedekli olur
  - Kabul: Verilen geçerli JSON döndüren model, olunca görev çalışır, beklenen çıktı şemadan geçer ve "yz" aktörlü bir kayıt düşer; Verilen şemaya uymayan yanıt, olunca görev çalışır, beklenen modele hata listesiyle en çok 2 onarım isteği gider; Verilen onarımdan sonra da geçersiz, olunca görev sürer, beklenen sıradaki modele geçilir; Verilen tüm modeller tükenir ya da süre dolar, olunca görev biter, beklenen `{ ok: false, neden }` döner ve hiçbir durum değişmez
  - Kabul onayı: evet
  - Ne: Yeni `mdk-gorev.mjs:1-200`.
    - `gorevCalistir({ ad, girdi, sema, modeller, onarim: 2, sure, kos })`.
    - Küçük şema doğrulayıcı: `type`, `required`, `enum`, `properties`, `items`.
    - Model çağrısı `mdk-ortak.mjs` `kos` ile yapılır, testte enjekte edilir.
    - Kayıt `.mdk-log/gorev.jsonl`'a gider.
  - Kapı: `node test/mdk-gorev.test.mjs` — sahte model ile 4 senaryo.

- [ ] 336. Başarısızlık nedeni önce kuralla bulunur
  - Kabul: Verilen kapı çıktısında `ERR_MODULE_NOT_FOUND`, olunca sınıflanır, beklenen "ortam" kuralla bulunur ve model çağrılmaz; Verilen SORUN.md "test mantıksız" diyor, olunca sınıflanır, beklenen "kapı yanlış" olur; Verilen `AssertionError`, olunca sınıflanır, beklenen "model zayıf" olur; Verilen hiçbir kurala uymayan çıktı, olunca sınıflanır, beklenen karar modeli `mdk-gorev` ile çağrılır ve sonuçta kaynak "yz" yazar; Verilen sınıflama yapıldı, olunca `kararmodel.jsonl`'a bakılır, beklenen `kaynak: kural|yz` alanı vardır
  - Kabul onayı: evet
  - Ne: Yeni `mdk-sinif.mjs:1-90`, `mdk-karar.mjs:60-121`.
    - `basarisizlikSinifla({ kapiCikti, sorun, kod })` için kural tablosu.
    - `mdk-karar` önce kurala bakar, YZ'yi `gorevCalistir` ile çağırır.
  - Kapı: `node test/mdk-sinif.test.mjs`
  - Bağlı: 335

- [ ] 337. Panel yorumu önce kuralla sınıflanır
  - Kabul: Verilen yorum "tamamdır geliştir", olunca sınıflanır, beklenen "onay" kuralla bulunur; Verilen "hayır böyle olmaz", olunca sınıflanır, beklenen "red" olur; Verilen soru işaretiyle biten yorum, olunca sınıflanır, beklenen "soru" olur; Verilen belirsiz uzun yorum, olunca sınıflanır, beklenen model çağrılır; Verilen uyandırıcı yorum alır, olunca istem kurulur, beklenen sınıf ve kaynağı istemde yazar
  - Kabul onayı: evet
  - Ne: `mdk-sinif.mjs:90-140`, `mdk-uyandir.mjs:62-74`.
    - `yorumSinifla` anahtar sözcük tablosu: Türkçe, `tr` küçük harf.
    - `yorumSinifi` önce kurala bakar.
  - Kapı: `node test/yorum-sinif.test.mjs`
  - Bağlı: 336

- [ ] 338. Hakem yerine senaryo eşleme: kapı her senaryoyu kapsıyorsa model çağrılmaz
  - Kabul: Verilen kapı dosyası tüm `// Senaryo N` etiketlerini içeriyor ve geçti, olunca story geçer, beklenen hakem modeli çağrılmaz ve `hakem.jsonl`'a `kaynak: senaryo, hukum: gecti` yazılır; Verilen iki senaryonun etiketi yok, olunca story geçer, beklenen hakem yalnız bu iki ölçüt için çağrılır; Verilen `- İncele: evet` olan story, olunca geçer, beklenen hakem eskisi gibi tüm ölçütlerle çağrılır
  - Kabul onayı: evet
  - Ne: `mdk-adim.mjs:355-375`, `mdk-hakem.mjs:60-110`.
    - Hakem bloğu önce `mdk-senaryo.mjs` `kapsamDenetle` çağırır.
    - `mdk-hakem` isteğe bağlı `--olcutler 2,4` alır.
  - Kapı: `node test/hakem-senaryo.test.mjs`
  - Bağlı: 335

- [ ] 339. Plan gönderme aracı: plan motora tipli bir taslak olarak gelir
  - Kabul: Verilen Claude ya da Antigravity MCP ile `mdk_plan_gonder` çağırır, olunca plan doğrulanır, beklenen "plan gönderildi" olayı yazılır, Epic "onay bekliyor" olur ve story'ler henüz PLAN'a yazılmaz; Verilen eksik Kabul ya da Kapı, olunca gönderilir, beklenen araç hatayla döner ve eksik alanı söyler; Verilen uygulamada "Planı onayla" ya da ExitPlanMode kancası, olunca onay gelir, beklenen motor gönderilmiş planı (numara kaydırmalı) yazar ve Epic "gelistirme" olur; Verilen onaydan sonra plan değişmiş (özet farklı), olunca onay gelir, beklenen reddedilir ve yeniden gönderme istenir
  - Kabul onayı: evet
  - Ne: `mdk-mcp.mjs:16-80`, `mdk-motor.mjs:1-260`, `mdk-plan-kanca.mjs:30-70`.
    - Yeni `mdk_plan_gonder { epic, plan }` aracı.
    - Motorda `plan.gonderildi` (sha256 özeti) ve `plan.onaylandi` komutları. Doğrulama `mdk-epic.mjs` plan-onay ile ortak işlevden gelir; onu 326 dışa aktarmış olur.
    - Kanca, gönderilmiş plan varsa onu onaylar.
  - Kapı: `node test/plan-gonder.test.mjs`
  - Bağlı: 326

- [ ] 340. Koruma kancası: Claude durum dosyalarına ve süreç komutlarına doğrudan dokunamaz
  - Kabul: Verilen uygulamadaki Claude oturumu PLAN.md, `yapilacaklar.json` ya da `.mdk/olaylar.jsonl`'u düzenlemek ister, olunca araç çağrılır, beklenen kanca reddeder ve "mdk_plan_gonder kullan" der; Verilen Claude `mdk-epic.mjs gelistir|karar|plan-onay` ya da `git cherry-pick|reset --hard` çalıştırmak ister, olunca çağrılır, beklenen reddedilir; Verilen Claude test dosyası yazar ya da `mdk-epic durum` çalıştırır, olunca çağrılır, beklenen izin verilir; Verilen kanca ayarı, olunca oturum açılır, beklenen PostToolUse'un yanında PreToolUse da bulunur
  - Kabul onayı: evet
  - Ne: Yeni `mdk-koruma.mjs:1-90`, `uygulama/terminal.mjs:55-65`.
    - stdin'den kanca JSON'u okunur; yasak yol ya da komut desenine uyan çağrıda çıkış 2 verilir, nedeni stderr'e yazılır.
    - `kancaAyarYaz`'a PreToolUse eklenir, eşleşme `Edit|Write|MultiEdit|Bash`.
  - Kapı: `node test/mdk-koruma.test.mjs`
  - Bağlı: 339

- [ ] 341. Epic sonu kendiliğinden: inceleme, sadelik raporu, arşiv ve pano tek adımda
  - Kabul: Verilen Epic'in son story'si birleşti, olunca motor Epic sonunu işler, beklenen sadelik raporu, pano "bitti" ve arşiv tek commit'te olur; Verilen planda `Görev inceleme:` var, olunca Epic biter, beklenen `mdk-incele` son story için arka planda kendiliğinden başlar ve sonucu olay olarak yazılır; Verilen inceleme uyumu 80'in altında, olunca sonuç gelir, beklenen Epic iç durumu "inceleme bekliyor" olur ve bekçi bunu bulgu olarak gösterir
  - Kabul onayı: evet
  - Ne: `mdk-motor.mjs:190-260`, `mdk-fsm.mjs:1-200`.
    - Motora `epicSonu` dalı eklenir; `mdk-sadelik.mjs` `epicSonu` ve ayrık süreçte `mdk-incele.mjs` kullanılır.
    - `mdk-fsm.mjs`'te `inceleme_bekliyor` geçişleri olur.
  - Kapı: `node test/epic-sonu-motor.test.mjs`
  - Bağlı: 327, 328

- [ ] 342. PLAN.md tamamen olaylardan üretilir
  - Kabul: Verilen göç edilmiş proje, olunca PLAN.md olaylardan yeniden üretilir, beklenen bugünkü dosyayla bayt bayt aynı olur ve Epic dışı bölümler (baş kısım, "Karar notu", "Süreç", "Sonraki iyileştirmeler") yerinde ve aynı sırada kalır; Verilen PLAN.md elle değiştirildi, olunca bekçi çalışır, beklenen fark "elle düzenleme" olarak gösterilir ve `--duzelt` olaylardaki hâle döndürür; Verilen yeni story'ler onaylandı, olunca PLAN.md üretilir, beklenen story metni olaydaki metinle aynı olur
  - Kabul onayı: evet
  - Ne: `mdk-izdusum.mjs:170-330`, `mdk-motor.mjs:1-120`.
    - `planUret(durum)`.
    - Göç olayları her bölümün ham metnini ve sırasını taşır (`ilklendir` genişler).
    - Baş kısım `ayar.degisti`, story blokları `plan.onaylandi` olayından gelir.
  - Kapı: `node test/plan-uret.test.mjs` — gerçek `PLAN.md`'nin geçici kopyasıyla gidiş-dönüş eşitliği sınanır.
  - Bağlı: 330, 339

- [ ] 343. Otonom döngü: onaylanan plan kendiliğinden koşar
  - Kabul: Verilen "Otomatik koşu" açık ve bir plan onaylandı, olunca motor olayı yazar, beklenen uygulama "Koştur"a basılmadan story'leri sıraya alır; Verilen kota doldu (çıkış 6), olunca döngü sürer, beklenen yeni koşu başlamaz ve açılış saatinde kendiliğinden devam eder; Verilen story eskale oldu (çıkış 2), olunca döngü sürer, beklenen o Epic durur ve diğer Epic'ler sürer; Verilen ayar kapalı, olunca plan onaylanır, beklenen hiçbir şey kendiliğinden başlamaz
  - Kabul onayı: evet
  - Ne: `uygulama/kosu.mjs:290-379`, `uygulama/ayar.mjs:1-60`.
    - Olay günlüğü izlenir (`fs.watch`, yoksa 5 sn yoklama).
    - `plan.onaylandi` gelince ayar açıksa `kostur`, Epic'in story'leriyle çağrılır.
    - Ayar `otomatikKosu` adıyla tutulur.
  - Kapı: `node test/uygulama-otonom.test.mjs`
  - Bağlı: 333, 341

- [ ] 344. Kod standardı bekçisi: kurallar kodla denetlenir
  - Kabul: Verilen bir koşu dış paket import eden dosya ekledi, olunca kapı sonrası denetim çalışır, beklenen deneme başarısız olur ve ihlal yürütücüye ipucu olarak gider; Verilen yeni döngüsel import, olunca denetlenir, beklenen döngüdeki dosyalar sırayla söylenir; Verilen bir dosya `standart.json`'daki satır tavanını ilk kez aştı, olunca denetlenir, beklenen ihlal olur, ama taban çizgisinde zaten aşkın olan dosya yalnız büyüdüyse uyarı olur; Verilen katman kuralı (ör. `panel/` → `uygulama/` yasak), olunca ihlal eden import eklenir, beklenen ihlal olur; Verilen makinede `sg` (ast-grep) kurulu ve `kurallar/*.yml` var, olunca denetlenir, beklenen bulguları da eklenir, kurulu değilse sessizce atlanır
  - Kabul onayı: evet
  - Ne: Yeni `mdk-standart.mjs:1-200`, yeni `standart.json:1-30`, `mdk-adim.mjs:320-332`.
    - Kapı sonrası regresyondan sonra koşar; ihlalde `neden='standart'` olur.
    - `mdk-bekci.mjs` de standardı çağırır.
  - Kapı: `node test/mdk-standart.test.mjs`
  - Bağlı: 330

- [ ] 345. Epic ekranında deterministiklik satırı: YZ payı ve bekçi bulguları tek bakışta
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
