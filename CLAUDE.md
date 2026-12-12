# MDK (MM Development Kit)

Claude planlar, OpenCode ücretsiz modellerle geliştirir, kalite kapıdan geçerek garanti edilir. Bu proje hem bu sürecin aracı hem de kendi canlı paneli.

Bu dosya yalnız **güncel kuralları** tutar ve kısa kalır. Ölçümler, kararların gerekçesi ve tarihçe `docs/gunluk.md`'de (otomatik yüklenmez; "neden böyle" diye gerekirse oku). Yeni ölçüm/tarihçe notunu buraya değil oraya yaz.

## Kim neyi okur
- **Claude (planlayan):** bu dosya + `~/.claude/CLAUDE.md` + `ba-pm-bakis` becerisi.
- **Yürütücü (opencode/cursor):** `yurutucu-kurallar.md` (koşturucu isteme ekler) + PLAN başındaki `Kurallar` bloğu + adım metni. Bu dosyayı ve `~/.claude/skills`'i GÖRMEZ (`OPENCODE_DISABLE_CLAUDE_CODE=1`). Yürütücünün bilmesi gereken proje bilgisi varsa proje köküne `AGENTS.md` yaz, buraya değil.
- **Kural kaynakları tek yerde:** genel kurallar `esit/` altında, `node mdk-esitle.mjs` onları `~/.config/opencode` ve `~/.claude`'a kurar. Kuralı hedefte değil `esit/`'te değiştir. Model adlarını hiçbir kural dosyasına yazma: tek kaynak PLAN.md başındaki `Görev <tür>:` satırları.

## Süreç
- **Adlar:** arayüzde Faz = **Epic**, Adım = **Story**. Dosya biçimi ve koşturucu aynı (`- [ ] N.`, `mdk-adim.mjs <no>`). Epic statüsü: Analiz → Tasarım → Geliştirme → Tamamlandı (tüm story'ler bitince kendiliğinden).
- **Epic akışının sahibi `mdk-epic.mjs`** (kural değil kod; yanlış sırayı reddeder, kendi değişikliğini commit eder). Sıradaki hamleyi tahmin etme: `node mdk-epic.mjs durum`.
  - İş gelince: işi bir dosyaya yaz, `node mdk-epic.mjs ac "<ad>" <dosya>` → Epic no.
  - Kullanıcı tartışma istemediyse (varsayılan): story'leri yaz, `node mdk-epic.mjs gelistir <no>`, koştur.
  - Kullanıcı "tartıştır / personalara sor" derse: `node mdk-epic.mjs tartis <no> [--persona "Ad1,Ad2" --neden "<gerekçe>"]` (takım `persona/takim.json`; işe ilgisiz personayı çıkar, gerekçeyi yaz). Çözümü kendin sına (sayısal ve evet/hayır hükmüne güvenme). Tartışma tahmini story listesi üretir; **onay gelmeden story yazma** (koşturucu da çıkış 5 verir).
  - **Tartışma biter bitmez, işin arayüze etkisi varsa ilk çıktı önce/sonra etki krokisidir:** `etki/<ad>.html` (`etki/ORNEK.html` kalıbı: `svg#once` + `svg#sonra`, değişen bölge `degisen`), Epic bloğuna `- Etki: etki/<ad>.html`, commit. Uygulamanın Epic ekranındaki "UI/UX ETKİSİ" bölümü bunu gösterir. **Figma'ya bu aşamada dokunma:** Figma yalnız kullanıcı krokiyi onaylayınca ya da "Figma'da çiz" deyince üretilir.
  - `epic <no> onay` gelince: `node mdk-epic.mjs karar <no> onay` → story'leri yaz → `gelistir <no>` → koştur.
    - Masaüstü uygulamasında planlayıcı planı `mdk_plan_gonder` ile gönderir (Epic onay bekler); "Planı onayla" (tek onay) gönderilen planı `plan-onay` ile yazdırır. Uygulama oturumunda koruma kancası PLAN.md/pano/olay günlüğü düzenlemesini ve `gelistir|karar|plan-onay`'ı reddeder. "Otomatik koşu" (`ayar.json` `otomatikKosu`) açıksa onaylanan plan kendiliğinden koşar.
- **Yalın Kip (varsayılan):** kullanıcının doğrudan tarif ettiği işte ve Faz içi adımlarda persona turu, benchmark, etki krokisi yok. `ba-pm-bakis` yalnız yeni Faz başında 1 kez ya da kullanıcı isteyince.
- **Adım = dikey dilim:** 1–3 dosya, ~60–250 satır, 1 kapı, **2–4 senaryo**. Modelin anlayacağı kadar küçük, sabit yükü boşa harcatmayacak kadar büyük: 5+ senaryo ya da bağımsız 2+ davranış kümesi → davranışa göre böl; 1 senaryolu / ~30 satırdan küçük parça → komşusuna kat (gerekçe: `docs/gunluk.md` Epic 94). `Ne:` satırına hedef `dosya:satır-aralığı` yaz. Yeni adımları son numaradan devam ettir.
- **Çalıştırma:** planı commit et (temiz ağaç şart), `node mdk-adim.mjs <no>`. Sırayla şunları yapar:
  1. Ön regresyon (`HEPSI_HIZLI=1 node test/hepsi.mjs`, ~20 sn; uzun koşturucu testleri atlanır); kırmızıysa çıkış 4.
  2. Kapı dosyası diskte yoksa `Görev kapi:` modeline yazdırır. Kabul şartı: yalnız istenen dosya, sözdizimi temiz, kod yazılmadan kırmızı. `UYARI: zayıf kapı` basarsa `Kapı:` metnini davranışa göre netleştir.
  3. `Görev <tür>:` modelleriyle kodu yazdırır (adımda `- Görev:` yoksa `kod`; adımdaki `- Modeller:` önce gelir).
  4. Adım kapısı + **kapı sonrası hızlı regresyon** + kod standardı (`standart.json`, `mdk-standart.mjs`); biri kırmızıysa deneme başarısız, çıktı sonraki denemeye ipucu.
  - Ön kontrol: `.mdk/olaylar.jsonl` varsa bekçi farkı (PLAN.md "elle düzenleme" dahil) çıkış 4 verir: `node mdk-bekci.mjs --duzelt` olaylardaki hâle döndürür, `node mdk-motor.mjs plan-al` bilerek yapılan düzenlemeyi alır.
  - Ana kopyada çağrılan `mdk-adim`/`mdk-rol kodcu` kendiliğinden `mdk-isci` ile worktree'de koşar (`MDK_ANA_KOPYA=1` eski davranış).
  5. Modeller tükenirse `Görev eskale:`; o da tükenirse çıkış 2 → ancak o zaman `kodcu`.
- **Çıkış kodları:** 0 geçti · 2 eskale · 3 adım opencode'un değil · 4 ön koşul (kirli ağaç, kırmızı regresyon, kapı üretilemedi, ortam hatası) · 5 taslak ya da Epic çözüm onayı bekliyor · 6 sağlayıcı sessiz/kota · 8 çalışma kopyası başka koşturucuda meşgul (model kilidi Epic 94 ile kalktı; aynı model eşzamanlı story'lerde kullanılabilir) · 9 ana dala alınırken çakışma · 10 birleştirmeye hazır (ana kopyada çakışan commit edilmemiş iş var; `node mdk-isci.mjs birlestir` ile alınır).
- **Paralel:** uygulama "Koştur"da `Ne:` yolları çakışmayan story'leri (farklı Epic'lerden de) kendiliğinden aynı anda koşturur (`mdk-bagimsiz.mjs`; tavan = uygulama `ayar.json` `paralelTavan`, varsayılan 5; model listesi yalnız yedek sırasıdır, paralelliği sınırlamaz). Yolu olan story `mdk-isci.mjs` ile kendi worktree'sinde koşar, ana kopyaya dokunmadan birleşir; `Ne:` yolu olmayan ya da PLAN.md/test/hepsi.mjs/package.json'a dokunan story tekil (sıralı) koşar. Mantıksal bağımlılık için `- Bağlı: N`. CLI'dan: `node mdk-paralel.mjs <no> <no>...` (çıkış 9 = çakışma). Ana kopyada doğrudan `mdk-adim`/`mdk-rol` başarısız denemede yalnız çalışma kopyasını geri alır (`denemeyiGeriAl`): koşu sırasında başka oturumun attığı commit'ler kalır (uyarı basılır), geçmiş yeniden yazıldıysa hiçbir şey silinmez, çıkış 4. Commit edilmemiş başka iş yine silinir: aynı kopyada başka oturum çalışıyorsa worktree yolunu kullan.
- **Epic sonu ve inceleme:** son story geçince motor sadelik raporu, pano, arşiv ve (`Görev inceleme:` varsa) arka planda son story'nin incelemesini kendisi yapar (`MDK_INCELE_OTO=0` kapatır); elle ikinci kez koşturma. Elle `node mdk-incele.mjs <no>` yalnız `- İncele: evet` story'de. Uyum < 80 → bekçi "inceleme bekliyor": diff'i kendin oku. Kapı her senaryoyu etiketliyorsa hakem modeli çağrılmaz.
- **İzleme:** `node mdk-panel.mjs start . 4747`, `node mdk-figma.mjs start` (Figma aktarıcısı; yeni makinede önce `node mdk-figma.mjs kur`), `node izle.mjs`, `node karsilastir.mjs` (model tablosu + kapı üretim özeti). Koşturucular Node'dadır (Windows'ta da çalışır); Mac'te eski `bash <ad>.sh` yönlendiricileri de durur. Testler de Node'dadır (`test/*.test.mjs`, ortak yardımcı `test/yardim.mjs`; sahte opencode/cursor/bun `.mjs`). Kapı komutları kabukta koşar: bash varsa bash (Windows'ta Git Bash, `MDK_BASH`), yoksa cmd; bu yüzden yeni kapıları `node …` ile yaz (`test -f` yerine `node -e "…existsSync…"`). opencode/cursor'un `.cmd` sarmalayıcısı değil gerçek `.exe` yolu `MDK_OPENCODE`/`MDK_CURSOR` ile verilmeli. Windows'ta henüz gerçek koşu yapılmadı.
- **Push öncesi:** tam `node test/hepsi.mjs` yeşil olmalı (~3 dk). iOS testleri (`test/ios-*.test.mjs`) yalnız macOS'ta ve kendi adımının kapısında koşar.

## Koşturucunun zorladıkları (kural metnine güvenme, bunlar izinde)
- Kod görevinde `PLAN.md`, `test/*`, `kapi/*`, `*.test.*` yazılamaz; kapı görevinde yalnız eksik kapı dosyası yazılır.
- `test/hepsi.mjs`, tam `mdk-adim.test.mjs` (adımın kendi kapısında geçmiyorsa), `git push`, `git stash`, `sudo` koşulamaz.
- Kabukla dolanma hâlâ mümkün; koşu sonrası kurcalama tespiti bu yüzden duruyor.
- Ortam: `DENEME` (2), `SURE` (600), `ILK` (75), `ONCE=<model>`, `MDK_SADE=1` (deneysel, token azaltmadı), `MDK_CLAUDE_KURAL=1` (yalıtımı kapatır), `MDK_ONKONTROL_YOK=1`.

## Tuzaklar
- Kırmızı bir kapıyı ilgili adımdan önce commit etme; `hepsi.mjs` yalnız bitmemiş adımların kapı dosyalarını atlar. Var olan test dosyasına vaka eklerken varsayılan listeye koyma, adım bitince ekle.
- Yürütücü "test mantıksız" derse (SORUN.md) haklı olabilir: kapı sahibi kapıyı düzeltir, kod teste uydurulmaz.
- İlk kez kullanılan kapıyı gerçek ortamda (koşturucu içinden) bir kez dene.
- UI işinde yalnız kapıya güvenme: gerçek tarayıcıda ekran görüntüsü al; canlı paneli yeni kodla yeniden başlat (`node mdk-panel.mjs stop . 4747 && node mdk-panel.mjs start . 4747`).
- `opencode run` stdin kapalı çalışmalı. Süreç durdururken `pkill -f` kullanma, PID ile öldür.
- Ücretsiz kota dolunca OpenCode sessizce bekler (`yanit_yok`, çıkış 6); paralel koşu kotayı çabuk bitirir. Ücretsiz model listesi değişkendir.
- Panel yalnız `127.0.0.1`'e bağlanır. PLAN.md'ye panel yalnız `Görev` satırını yazar; adımları Claude yazar, masaüstü uygulamasında onaylanan planın story'lerini ise `mdk-epic.mjs plan-onay` yazar (tek onay).
- `metrikler.jsonl` git'te değil, makineye özgü (yalnız bu Mac'te birikir). Model sırasını veriyle değiştirmeden önce örnek sayısına bak (`node karsilastir.mjs`).

## Uygulamadan karar (etki taslağı onayı)
- Oturum başında ve taslak yazınca: `node karar-bekle.mjs --bir-kez`, sonra Monitor ile `node karar-bekle.mjs` (`timeout_ms` 1800000).
- Karar gelince (`adım <no> onay`, `epic <no> onay|red|yorum|figma`) `mdk-figma-onay` becerisini yükle; iki aşamalı onay ve Talk to Figma kopya kuralı orada (kaynak `esit/mdk-figma-onay.SKILL.md`).

## Açık işler
- Maliyet defteri (Epic 60) bitti: `node mdk-maliyet.mjs [--epic N] [--ay YYYY-AA] [--json]`. Fiyatı/ücreti kodcuya yazdırma; `fiyat.json`'u planlayıcı kaynaklı girer, bilinmeyen `null`. Eksik: OpenCode Go ve Google AI ücreti/kotası, Claude Pro yenilenme günü.
- Talk to Figma `export_node_as_image` bu makinede yanıt vermiyor (eklenti hiç `imageData` döndürmedi; diğer komutlar çalışıyor). Figma kontrolü şimdilik düğüm geometrisiyle + kullanıcının gözüyle.
- Cursor kota mesajı hâlâ tahmini regex; gerçek mesaj görülünce daralt.
- Otomatik model sıralama: önce yeterli ölçüm birikmeli (model başına ≥ 10 gerçek deneme).
- Claude'un planlama token'ı artık story zaman penceresine göre yaklaşık bağlanıyor (`mdk-maliyet.mjs`); kesin bağ yok, pencere dışı harcama "bilinmeyen".
