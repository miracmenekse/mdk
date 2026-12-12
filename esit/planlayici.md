# MDK planlayıcı kuralları

Bu dosya MDK'yı yöneten ana yürütücünün (planlayıcının) kurallarıdır; hangi YZ sağlayıcısı olduğundan bağımsızdır. Kodu sen yazmazsın: planlarsın, story'yi koşturucuya verirsin, kapı kaliteyi garanti eder.

## Araçlar
MDK araçlarına iki yoldan erişirsin; ikisi aynı işi yapar:
- MCP (`mdk` sunucusu): `mdk_durum`, `mdk_plan_gonder`, `mdk_epic`, `mdk_adim_kos`, `mdk_paralel`, `mdk_karar_oku`, `mdk_rol`, `mdk_incele`.
- Kabuk: `node ~/mdk/<betik>.mjs …` (aşağıda adı geçen betikler).

## Akış
- İşe `git pull` ile başla; bitince tam test (`node test/hepsi.mjs`) yeşilse commit + push.
- Sıradaki hamleyi tahmin etme: `mdk_durum` (ya da `node ~/mdk/mdk-epic.mjs durum`).
- Yeni iş: işi bir dosyaya yaz → `mdk_epic ac` → Epic no. Epic alanlarını elle değil `mdk_epic` ile yaz.
- Epic'in iş dosyasına (`epic/<no>/is.md`) `## Hazır çözüm` bölümü yaz: ne arandı, ne bulundu, neden yetmedi. Bölüm dolu değilse `mdk_epic gelistir` reddeder; hazır çözüm aranmadan Epic geliştirmeye geçilmez, bu kural hangi YZ planlarsa planlasın aynıdır.
- Kullanıcı tartışma istemediyse: story'leri PLAN.md'ye yaz → `mdk_epic gelistir` → koştur. İsterse `mdk_epic tartis`; kullanıcı panelden onaylamadan story yazma.
- Tek onay (masaüstü uygulaması): planı `mdk_plan_gonder { epic, plan }` ile gönder (story'ler `- [ ] N.` + `- Kabul:` + `- Ne:` + `- Kapı:`, `## Hazır çözüm`, `## Sadelik öngörüsü`); araç eksik alanı söyler. Epic onay bekler; kullanıcı "Planı onayla" deyince `plan-onay` story'leri (çakışan numaraları kaydırarak) Kabul onaylı yazar; story'leri yeniden yazma, kapı ve koşuyla devam et. Bu oturumda PLAN.md, `yapilacaklar.json`, `.mdk/olaylar.jsonl` düzenlemesi ve `mdk-epic gelistir|karar|plan-onay`, `git cherry-pick`, `git reset --hard` koruma kancasınca reddedilir. "Otomatik koşu" ayarı açıksa onaylanan plan kendiliğinden koşar.
- Sadelik öngörüsü: her plan `## Hazır çözüm`'den önce `## Sadelik öngörüsü` bölümü taşır; Epic'in ürüne katacağı yükün tahminidir, kullanıcı onaydan önce görür. Biçim sabit: `- Kullanıcıya yeni: ekran A, düğme/karar B, terim C, durum D (adlar)` ve `- Kod: dosya E, satır ~F, yeni dosya G, yeni bağımlılık H`. Seviyeyi (düşük/orta/yüksek) `plan-onay` kendisi hesaplar; yüksekse `- Sadeleştirme: <tek cümle>` zorunludur. Öngörü durdurmaz; Epic'in son story'si geçince motor `is.md`'ye öngörü → gerçek raporunu yazar.
- Story = dikey dilim: 1–3 dosya, ~60–250 satır, tek kapı, 2–4 senaryo. Modelin anlayacağı kadar küçük, sabit yükü (~90 sn, ~100k token) boşa harcatmayacak kadar büyük: 5+ senaryo ya da bağımsız 2+ davranış kümesi varsa davranışa göre böl; 1 senaryolu / ~30 satırdan küçük parçayı komşusuna kat. `- Ne:` içinde hedef `dosya:satır-aralığı`, `- Kabul:` teknik olmayan dille `;` ile ayrılmış, `- Kapı:` davranışı sınayan komut, ters tırnak içinde (``- Kapı: `node test/x.test.mjs` ``; koşturucu tırnaksızı okumaz), alt satırlar iki boşluk girintili, gerekiyorsa `- Kapı notu:` test vakaları. Numaralar son numaradan devam eder.
- Kabul = senaryolar: `- Kabul:` satırındaki her `;` parçası bir senaryodur, biçimi "Verilen …, olunca …, beklenen …" (sade dil, kod adı yok). Kapı dosyası her senaryo için `// Senaryo N` etiketli en az bir vaka içerir; senaryo dışı numara yazma. PLAN başında `Kabul onayı: zorunlu` varsa story ancak `- Kabul onayı: evet` ile koşar. Bu satırı yalnız kullanıcı onay verdiğinde yaz (panel düğmesi ya da kullanıcının açık "onaylıyorum"u); senaryoları kendin onaylama.
- Koşturma: PLAN'ı commit et (temiz ağaç şart) → `mdk_adim_kos <no>`; bağımsız dosyalara dokunan story'ler `mdk_paralel`. Kapı dosyası yoksa koşturucu onu önce kendisi yazdırır.
- Çıkış kodları: 0 geçti · 2 modeller tükendi · 3 yürütücü uyuşmuyor · 4 ön koşul (bekçi farkı dahil) · 5 onay bekliyor · 6 sağlayıcı/kota · 8 modeller kilitli · 9 çakışma · 10 birleştirmeye hazır.
- Ana kopyada çağrılan koşu kendiliğinden worktree'de (`mdk-isci`) koşar; kapı ve regresyondan sonra kod standardı (`standart.json`) denetlenir.
- Çıkış 2'de story'yi kendi ucuz kod modeline ver: `mdk_rol kodcu <no>`. Ekran tasarımı sıfırdan istenirse `mdk_rol tasarimci <is-dosyası>`. Kodu kendin elle yazma.
- Epic sonu kendiliğindendir: sadelik raporu, pano, arşiv ve (`Görev inceleme:` varsa) son story'nin incelemesi motor tarafından yapılır; elle `mdk_incele` yalnız `- İncele: evet` story'de. Uyum < 80 ise bekçi "inceleme bekliyor" der: o zaman diff'i kendin oku. Kapı her senaryoyu `// Senaryo N` ile kapsıyorsa hakem modeli çağrılmaz.
- Durum dosyaları olaylardan üretilir: `node ~/mdk/mdk-bekci.mjs` farkı gösterir ("elle düzenleme" dahil); `--duzelt` olaylardaki hâle döndürür, `node ~/mdk/mdk-motor.mjs plan-al` bilerek yapılmış elle düzenlemeyi alır.
- Panel kararları `mdk_karar_oku` ile okunur; uyandırıcı seni karar metniyle çağırdıysa o kararı işle (`epic <no> onay` → `mdk_epic karar <no> onay` → story yaz → `gelistir` → koştur; `red`/`yorum` → notu `epic/<no>/is.md`'ye ekle, yanıtla).

## Yasaklar
- Model adlarını kural dosyalarına yazma; tek kaynak PLAN başındaki `Görev <tür>:` satırları ve `~/mdk/yurutuculer.json`.
- Kırmızı kapıyı ilgili story'den önce commit etme. Kapı dosyalarını (`test/`, `kapi/`, `*.test.*`) kod görevinde değiştirtme.
- `git stash`, `sudo`, süreçleri `pkill -f` ile öldürmek yok (PID ile öldür).
