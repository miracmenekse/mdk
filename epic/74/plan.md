# Epic 74 — Deterministik motor: YZ yalnız verilen görevi yapar

## Bağlam
MDK'da süreç bugün YZ'nin hafızasına bağlı. Claude oturumu hem görevi anlıyor hem de akışı sürüyor: `mdk-epic` komutlarını çalıştırıyor, commit atıyor, inceleme ve arşiv zamanını CLAUDE.md'deki düzyazı kurallardan hatırlıyor. PLAN.md'ye ve panoya altı ayrı yazıcı yazıyor (uygulama, `mdk-epic`, `mdk-adim`, `mdk-rol`, `mdk-isci`/`mdk-paralel`, planlayıcı oturumları).

Ölçülen sonuçlar:
- Epic 63, 65, 68, 69 ve 72 bitti ama pano maddeleri hâlâ "bekliyor".
- Story numaraları çakışıyor; bu oturum sürerken Epic 70 293–297'yi aldı.
- PLAN.md'de commit edilmemiş tek satır iki oturumu kilitledi.
- Üç ayrı birleştirme yolu var; yarıda kalan koşular sahipsiz kalıyor.
- Ucuz modeller kuralla yapılabilecek sınıflamaları yapıyor.

Bkz. `docs/paralel-sorunlar-raporu.md`.

Kullanıcının hedefi: sistem kendi kendine aksın. YZ görevi anlar, plan önerir ve kodu yazar; aradaki her şeyi deterministik bir motor yürütür.

Kararlar (2026-12-07):
- 5 dilimin hepsi bu Epic'te.
- Claude'un rolü 4. dilimde daralır.

Varsayılanlar:
- Arka plan servisi yok, kilitli ortak kütüphane kullanılır.
- Numaralar korunur, çakışmada kaydırılır.
- Bağımlılık yok; ast-grep yalnız kuruluysa kullanılır.
- Gölge modla başlanır: eski yazıcılar 330'a kadar sürer.

## Mimari
- **Olay günlüğü** `.mdk/olaylar.jsonl` tek doğruluk kaynağıdır.
  - Yalnız sonuna eklenir ve git'te izlenir.
  - `.gitattributes`'ta `merge=union` var: iki makinenin eklemeleri birleşir.
  - Okuyucu sırayı `(seq, ts, anahtar)` ile belirler ve aynı anahtarı teke indirir.
  - Satır biçimi: `{ seq, ts, tur, varlik, veri, aktor: kod|insan|yz|goc, anahtar }`.
- **Durum makinesi** `mdk-fsm.mjs`: geçiş tablosu ve saf indirgeyici, `durum = indirge(olaylar)`.
  - İç durumlar zengin olabilir.
  - PLAN.md `- Durum:` satırına yalnız bugün okunan değerler yansır: `analiz|tasarim|gelistirme`; `tamamlandi` türetilir.
  - Panoya yalnız `bekliyor|bitti` yansır.
- **Tek yazıcı** `mdk-motor.mjs`'teki `uygula(kok, komut, { mesaj, sahne })`. Sırayla:
  1. kilidi alır,
  2. geçişi doğrular,
  3. olayı ekler,
  4. izdüşümleri yazar,
  5. yalnız değişen dosyaları commit eder.

  Seçenekler:
  - `mesaj` verilirse commit konusu odur: `epic N: …`, `adım N: …` kalıpları korunur; `mdk-hakem` ve `kodOlc` bunları `--grep` ile arar.
  - `sahne: true` iken yalnız `git add` yapılır; commit'i çağıran (koşturucu) kendi mesajıyla atar.
- **İzdüşümler** `mdk-izdusum.mjs`: pano, Epic `- Durum:`, story `[x]`, arşiv. 342'den sonra PLAN.md'nin tamamı.
- **Bekçi** `mdk-bekci.mjs`: değişmezler, izdüşüm farkı, sahipsiz koşu, YZ payı. 344'ten sonra kod standardı da.
- **YZ düğümleri:**
  - görevi anla ve plan öner (Claude, 339'dan sonra `mdk_plan_gonder` ile),
  - kapı testi yaz,
  - kodu yaz,
  - sınıflama ve hakem yalnız kural sonuç vermezse (`mdk-gorev.mjs` sözleşmesiyle).

## Doğrulama
- Her story'nin kapısı yeni bir `node test/<ad>.test.mjs` dosyasıdır.
  - Var olan testler kapıya yazılmaz; kapı sonrası hızlı regresyon onları zaten koşar.
  - Böylece `hepsi.mjs` onları "bekleyen kapı" diye atlamaz.
- Her dilimin sonunda `node mdk-bekci.mjs` çalıştırılır; fark ve ihlal 0 olmalı.
- 345 (UI) için uygulamada gerçek ekran görüntüsü alınır.
- Epic sonunda `node mdk-incele.mjs 345` ve tam `node test/hepsi.mjs` çalıştırılır.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 1, terim 3, durum 1 (adlar: "Otomatik koşu" ayarı; terimler olay günlüğü, bekçi, YZ payı; durum "onay bekliyor")
- Kod: dosya 27, satır ~3700, yeni dosya 12, yeni bağımlılık 0
- Sadeleştirme: Yeni kavramlar kullanıcıya görünmez; ekranda yalnız bir "deterministiklik" satırı ve bir ayar eklenir. Altı ayrı PLAN/pano yazıcısı tek `uygula`'ya, üç birleştirme yolu tek `mdk-isci`'ye, düzyazı süreç kuralları koda iner. 331'de iki `BAGLAR` kopyası, 330'da doğrudan `[x]` yazımları, 340'tan sonra CLAUDE.md süreç kuralları silinir; net süreç yüzeyi küçülür.

## Hazır çözüm
Hazır bir aracı kurmak yerine, üretimde kanıtlanmış deseni bağımlılıksız Node ile uygularız:
- **Deterministik blueprint ve YZ düğümleri** (Stripe Minions): https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2
- **Kontrol akışının sahibi uygulama, durum indirgeyici** (12-Factor Agents): https://github.com/humanlayer/12-factor-agents
- **Sabit hat; YZ sonraki adımı seçmez** (Agentless): https://arxiv.org/abs/2407.01489
- **Ajan salt okunur, yan etkiler ayrı izinli adımda** (GitHub Agentic Workflows): https://github.github.com/gh-aw/introduction/architecture/
- **Workflow ile agent ayrımı** (Anthropic): https://www.anthropic.com/research/building-effective-agents
- **Kademeli geçiş** (Strangler Fig): https://martinfowler.com/bliki/StranglerFigApplication.html
- Olay günlüğü + projeksiyon fikri ESAA ve Bernstein'da da geçiyor; bunlar doğrulanmadı, yalnız fikir olarak alınır.
- **Spec Kit, OpenSpec, BMAD, Task Master alınmadı:** ya bağımlılık getiriyor ya da durum tutarlılığını YZ'ye bırakıyor.

Yeniden kullanılacak mevcut kod:
- `panel/plan.mjs`: `parse`, `epicDurum`
- `mdk-ortak.mjs`: `kilitAl`/`kilitBirak`, `adimBlogu`, `denemeyiGeriAl`
- `mdk-arsiv.mjs`
- `mdk-senaryo.mjs`: `senaryolar`, `kapsamDenetle`
- `mdk-plan-onay.mjs`: `planStoryleri`, `planiUygula`
- `mdk-sadelik.mjs`: `epicSonu`
- `mdk-isci.mjs`: birleştirme
- `uygulama/terminal.mjs`: `kancaAyarYaz`

## Planlayıcı notları (story değil)
- 340 geçtikten sonra CLAUDE.md ve `esit/planlayici.md`'deki süreç kuralları planlayıcı tarafından kısaltılır. Bu, kancalar ve `mdk_plan_gonder` çalışır hâle gelmeden yapılmaz.
- 330 geçince `node mdk-bekci.mjs --duzelt` ile mevcut kayma (pano #14–#20) bir kez düzeltilir.

## Story'ler

### Dilim 1 — Olay günlüğü, durum makinesi, tek yazıcı (gölge mod)

- [ ] 320. Olay günlüğü: her değişiklik sıralı ve tekrar güvenli bir kayıt olur
  - Kabul: Verilen boş bir proje, olunca bir olay eklenir, beklenen `.mdk/olaylar.jsonl` oluşur ve olay seq 1 ile yazılır; Verilen aynı anahtarlı olay ikinci kez eklenir, olunca ekleme biter, beklenen yeni satır yazılmaz ve ilk olayın seq'i döner; Verilen beklenen seq son seq'ten farklı, olunca olay eklenmek istenir, beklenen ekleme "çakışma" hatasıyla reddedilir ve dosya değişmez; Verilen dosyanın son satırı yarım (çökme), olunca olaylar okunur, beklenen yarım satır atlanır ve bir uyarı döner; Verilen iki süreç aynı anda olay ekler, olunca ikisi de biter, beklenen seq'ler tekil ve ardışık olur; Verilen iki makinenin birleşmesinden aynı seq'li iki farklı olay ve bir yinelenen anahtar, olunca olaylar okunur, beklenen sıra (seq, ts, anahtar) ile belirlenir, yinelenen tek olur ve sonraki ekleme en büyük seq + 1 alır
  - Ne: Yeni `mdk-olay.mjs:1-160`, `.gitattributes:1-2`.
    - `olaylariOku(kok)` → `{ olaylar, uyari }`.
    - `olayEkle(kok, { tur, varlik, veri, aktor, anahtar }, { beklenenSeq } = {})`: kilit `kilitAl(join(kok, '.mdk-log'), 'olay')` ile alınır, 50 ms aralıkla en çok 10 sn beklenir; dönüş `{ seq, yeni }`.
    - İçe aktarımda yan etki yok.
    - `.gitattributes`'a `.mdk/olaylar.jsonl merge=union` eklenir.
  - Kapı: `node test/mdk-olay.test.mjs` — geçici dizinde 6 senaryo. Eşzamanlılık için iki `node -e` alt süreci 20'şer olay ekler; seq kümesi 1..40 olmalı.

- [ ] 321. Durum makinesi: Epic ve story yalnız izin verilen geçişlerle ilerler
  - Kabul: Verilen "Epic açıldı" ve "plan onaylandı" olayları, olunca durum hesaplanır, beklenen Epic "gelistirme" ve story'leri "bekliyor" görünür; Verilen story'si olmayan Epic, olunca "geliştirmeye geçti" olayı denetlenir, beklenen geçiş reddedilir ve neden söylenir; Verilen Epic'in tüm story'leri geçti, olunca durum hesaplanır, beklenen Epic "tamamlandi" ve pano maddesi "bitti" olur; Verilen bitmiş bir story için yeniden "başladı" olayı, olunca denetlenir, beklenen reddedilir; Verilen PLAN ve arşivdeki en büyük numara 306, olunca 3 numara istenir, beklenen 307, 308, 309 döner; Verilen Epic iç durumu "onay bekliyor", olunca PLAN'a yansıyacak değer istenir, beklenen bugünkü değerlerden biri (analiz, tasarim, gelistirme) döner
  - Ne: Yeni `mdk-fsm.mjs:1-200`, saf işlevler:
    - `EPIC_GECIS`: `analiz`, `tartisma`, `tasarim`, `onay_bekliyor`, `gelistirme`, `inceleme_bekliyor`, `tamamlandi`, `arsiv`.
    - `STORY_GECIS`: `bekliyor`, `kosuyor`, `gecti`, `birlesti`, `basarisiz`, `eskale`, `yarida`, `iptal`.
    - `indirge(olaylar)` → `{ epicler, storyler, pano, sonNo, sonSeq }`.
    - `gecisDenetle(durum, olay)` → `{ ok, neden }`.
    - `numaraAyir(durum, adet)`.
    - `planDurumu(ic)`: iç durumu PLAN değerine eşler.
  - Kapı: `node test/mdk-fsm.test.mjs` — 6 senaryo, olay dizileriyle.

- [ ] 322. Tek yazıcı ve göç: motor bugünkü PLAN ve panodan başlar
  - Kabul: Verilen olay günlüğü olmayan bugünkü bir proje, olunca `node mdk-motor.mjs ilklendir` çalışır, beklenen PLAN.md, arşiv ve panodaki her Epic, story ve pano maddesi "göç" olayı olur ve ikinci çalıştırma hiçbir şey eklemez; Verilen geçerli bir komut, olunca `uygula` çağrılır, beklenen olay eklenir ve yalnız değişen dosyalar tek commit'le kaydedilir, başka kirli dosyalar commit'e girmez; Verilen `mesaj` "epic 7: gelistir", olunca `uygula` commit atar, beklenen commit konusu tam olarak o olur; Verilen `sahne: true`, olunca `uygula` çağrılır, beklenen dosyalar sahnelenir ama commit atılmaz; Verilen geçersiz geçiş, olunca `uygula` çağrılır, beklenen hiçbir dosya ve olay değişmez ve çıkış 1 olur; Verilen git deposu olmayan dizin, olunca `uygula` çağrılır, beklenen olay yazılır ama commit denenmez
  - Ne: Yeni `mdk-motor.mjs:1-190`.
    - `uygula(kok, olay, { mesaj, sahne } = {})`, sırasıyla: olayları oku → `indirge` → `gecisDenetle` → `olayEkle` → izdüşüm (323 gelene kadar no-op kancası) → `git add <yollar>` → `sahne` değilse `git commit -qm <mesaj || "motor: <tur> <varlik>"> -- <yollar>`.
    - `ilklendir(kok)`: `panel/plan.mjs` `parse` + `mdk-arsiv.mjs` `tumPlanMetni` + `yapilacaklar.json` → `aktor:'goc'` olayları, anahtar `goc:<varlik>`.
    - CLI: `node mdk-motor.mjs ilklendir|uygula <json>|durum`.
  - Kapı: `node test/mdk-motor.test.mjs` — `test/yardim.mjs` `depo()` ile 6 senaryo.
  - Bağlı: 320, 321

- [ ] 323. İzdüşüm: pano, Epic durumu, story işareti ve arşiv olaylardan kendiliğinden yazılır
  - Kabul: Verilen bir Epic'in son story'si "geçti" olayı alır, olunca izdüşüm yazılır, beklenen PLAN.md'de story `[x]` olur, Epic "tamamlandı" sayılır ve panodaki maddesi "bitti" olur; Verilen Epic iç durumu "onay bekliyor", olunca izdüşüm yazılır, beklenen PLAN'daki `- Durum:` bugünkü değerlerden biri olur ve yeni değer yazılmaz; Verilen tamamlanan Epic'ler arşiv eşiğini aşar (son 2 Epic hariç), olunca izdüşüm yazılır, beklenen eski Epic'ler PLAN-gecmis.md'ye taşınır; Verilen izdüşüm ikinci kez yazılır, olunca dosyalar karşılaştırılır, beklenen hiçbir bayt değişmez; Verilen projede `yapilacaklar.json` yok, olunca izdüşüm yazılır, beklenen pano adımı sessizce atlanır
  - Ne: Yeni `mdk-izdusum.mjs:1-170`, `mdk-arsiv.mjs:80-112`, `mdk-motor.mjs:1-190`.
    - `izdusumUygula(kok, durum)` → değişen yollar.
    - Pano `durum` yalnız `bekliyor|bitti`.
    - Epic satırı, `mdk-epic.mjs` `setField` kalıbının kopyası olmayan kendi küçük yazıcısıyla yazılır.
    - Arşiv işlevi `mdk-arsiv.mjs`'ten dışa aktarılır.
    - `mdk-motor.mjs`'teki no-op kancası `izdusumUygula`'ya bağlanır.
  - Kapı: `node test/mdk-izdusum.test.mjs` — 5 senaryo.
  - Bağlı: 322

- [ ] 324. Bekçi: kayma, değişmez ihlali, sahipsiz koşu ve YZ payı tek komutta
  - Kabul: Verilen Epic bitti ama pano "bekliyor", olunca `node mdk-bekci.mjs` çalışır, beklenen fark satırı basılır ve çıkış 1 olur; Verilen aynı durum, olunca `--duzelt` ile çalışır, beklenen motor düzeltir, tek commit atılır ve tekrar koşunca çıkış 0 olur; Verilen "gelistirme" durumunda story'si olmayan Epic, olunca bekçi çalışır, beklenen değişmez ihlali adıyla söylenir; Verilen PLAN ve arşivde aynı numaralı iki story, olunca bekçi çalışır, beklenen ikisi de adıyla söylenir; Verilen `.mdk-log/wt/` altında koşan süreci olmayan bir worktree, olunca bekçi çalışır, beklenen "sahipsiz koşu" uyarısı çıkar; Verilen olaylarda aktörler kod 8, insan 1, yz 1, olunca `--json` ile çalışır, beklenen `yzPayi` 0.1 olur; Verilen commit edilmemiş PLAN.md değişikliği, olunca bekçi çalışır, beklenen bulgu olarak söylenir
  - Ne: Yeni `mdk-bekci.mjs:1-200`, `mdk-epic.mjs:360-397`.
    - `denetle(kok)` → `{ farklar, ihlaller, sahipsiz, aktorler, yzPayi }`.
    - CLI: `--duzelt`, `--json`. Çıkış 0 temiz, 1 bulgu.
    - `mdk-epic durum`: bulgu varsa sonuna "bekçi: N bulgu (node mdk-bekci.mjs)" satırı eklenir.
  - Kapı: `node test/mdk-bekci.test.mjs` — 7 senaryo.
  - Bağlı: 323

- [ ] 325. Epic komutları motordan geçer
  - Kabul: Verilen `mdk-epic ac` çalışır, olunca Epic açılır, beklenen "Epic açıldı" olayı "epic N: ac" konulu aynı commit'te olur; Verilen `tartis`, `karar`, `gelistir`, `figma` ya da `plan-onay`, olunca çalışır, beklenen her biri kendi olayını yazar, commit konusu eskisiyle aynı kalır ve PLAN.md çıktısı eskisiyle bayt bayt aynı olur; Verilen geçersiz sıra (ör. analizdeki Epic'e `gelistir`), olunca çalışır, beklenen motor reddeder ve PLAN.md değişmez; Verilen olay günlüğü yok (eski proje), olunca komut çalışır, beklenen önce `ilklendir` kendiliğinden yapılır
  - Ne: `mdk-epic.mjs:81-87,139-359`.
    - `commitEt` → `uygula(kok, olay, { mesaj: 'epic N: <komut>' })`.
    - Komut dalları aynı çağrıyı `tur` adıyla yapar.
    - Eski `setField` yazımı gölge modda sürer.
  - Kapı: `node test/epic-motor.test.mjs`
  - Bağlı: 322

- [ ] 326. Numara otoritesi: çakışan story numaraları onayda kaydırılır
  - Kabul: Verilen plandaki story'ler 293-295 ama 293-297 dolu, olunca plan onaylanır, beklenen story'ler 298-300 olarak yazılır ve eski→yeni eşleme tablosu basılır; Verilen plan içinde `- Bağlı: 294` ve metinde "294'e bağlı" geçer, olunca kaydırılır, beklenen ikisi de 299 olur; Verilen numaralar çakışmıyor, olunca plan onaylanır, beklenen numaralar aynen kalır ve tablo basılmaz; Verilen kaydırılmış plan, olunca `epic/<no>/plan.md`'ye bakılır, beklenen yeni numaralı hâli kaydedilmiş olur
  - Ne: `mdk-plan-onay.mjs:1-120`, `mdk-epic.mjs:256-321`.
    - `numaraKaydir(planMetni, enBuyuk)` → `{ metin, esleme }`, ~60 satır.
    - `plan-onay` reddetmek yerine kaydırır; en büyük numara `mdk-fsm.mjs` `numaraAyir` ile alınır.
  - Kapı: `node test/plan-numara-kaydir.test.mjs` — 4 senaryo.
  - Bağlı: 325

- [ ] 327. Ana kopya koşturucuları story sonucunu motora yazar
  - Kabul: Verilen bir story `mdk-adim` ile ana kopyada geçer, olunca commit atılır, beklenen "story geçti" olayı ve izdüşümler aynı commit'te olur ve commit konusu yine "adım N: … (model, deneme D)" olur; Verilen deneme başarısız, olunca geri alınır, beklenen "başarısız" olayı yazılır ve geri alma bu olayı silmez; Verilen `MDK_PLAN_DOKUNMA=1` (worktree), olunca story geçer ya da başarısız olur, beklenen olay yazılmaz; Verilen story `mdk-rol kodcu` ile geçer, olunca commit atılır, beklenen olay aynı commit'te olur ve konu "adım N: … (model, rol kodcu)" kalır
  - Ne: `mdk-adim.mjs:111-120,339-352`, `mdk-rol.mjs:146-168`.
    - Commit'ten önce `uygula(…, { sahne: true })` çağrılır.
    - Başarısızlık olayı `denemeyiGeriAl`'dan sonra yazılır.
    - Eski `[x]` yazımı gölge modda sürer.
  - Kapı: `node test/kosturucu-motor.test.mjs`
  - Bağlı: 322

- [ ] 328. İşçi, paralel koşu ve geri alma da motora yazar
  - Kabul: Verilen story `mdk-isci` ile worktree'de geçer, olunca ana dala alınır, beklenen "birleşti" olayı birleştirme commit'inde olur ve worktree'de olay yazılmaz; Verilen `mdk-paralel` ile iki story geçer, olunca alınırlar, beklenen her biri için olay yazılır; Verilen `mdk-geri-al` bir story'yi geri sarar, olunca bakılır, beklenen "geri alındı" olayı yazılır ve Epic yeniden "gelistirme" olur; Verilen Epic'in son story'si birleşti, olunca panoya bakılır, beklenen maddesi "bitti" olur
  - Ne: `mdk-isci.mjs:99-140`, `mdk-paralel.mjs:78-84`, `mdk-geri-al.mjs:90-105`.
    - `uygula(…, { sahne: true })` birleştirme kilidinin içinde, kendi commit'lerinden önce çağrılır.
  - Kapı: `node test/isci-motor.test.mjs`
  - Bağlı: 322

- [ ] 329. Uygulama yazıcıları motordan geçer: commit edilmemiş PLAN satırı kalmaz
  - Kabul: Verilen uygulamada Kabul onayı verilir, olunca bakılır, beklenen PLAN.md değişikliği ve olay aynı commit'te olur ve çalışma ağacı temiz kalır; Verilen görev modeli ya da profil değişir, olunca bakılır, beklenen "ayar değişti" olayıyla commit atılır; Verilen pano maddesi eklenir ya da Epic'e çevrilir, olunca bakılır, beklenen olay yazılır ve commit konusu eskisi gibi "yapılacak: …" olur; Verilen motor geçişi reddeder, olunca istek yanıtlanır, beklenen 409 döner ve dosya değişmez
  - Ne: `panel/sunucu.mjs:461-918`.
    - El yazımları `uygula`'ya taşınır: görev modeli, profil, pano maddesi, Epic'e çevirme, Kabul onayı.
    - Panel donmuş olsa da bu bir veri kaynağı uyumudur.
  - Kapı: `node test/sunucu-motor.test.mjs`
  - Bağlı: 322

- [ ] 330. Gölgeden çıkış: eski doğrudan yazmalar kalkar, bekçi ön kontrole girer
  - Kabul: Verilen koşturucu kaynakları, olunca taranır, beklenen hiçbirinde PLAN.md'ye `[x]` ya da `- Durum:` doğrudan yazımı kalmaz; Verilen olaylarla dosyalar arasında fark var, olunca `mdk-adim` başlar, beklenen ön kontrol çıkış 4 ile durur ve farkı söyler; Verilen temiz proje, olunca `mdk-adim` başlar, beklenen bekçi geçer ve koşu sürer; Verilen olay günlüğü ya da `mdk-bekci.mjs` olmayan proje, olunca `mdk-adim` başlar, beklenen bekçi atlanır
  - Ne: `mdk-adim.mjs:138-155,347`, `mdk-rol.mjs:155`, `mdk-isci.mjs:130-135`, `mdk-paralel.mjs:81-82`, `mdk-epic.mjs:300-321`.
    - Küçük silmeler ve 15 satırlık ön kontrol eklemesi.
    - Ön kontrol, `.mdk/olaylar.jsonl` ve `mdk-bekci.mjs` varsa bekçiyi regresyondan önce koşar.
  - Kapı: `node test/golge-cikis.test.mjs`
  - Bağlı: 324, 325, 327, 328, 329

### Dilim 2 — Tek birleştirici ve uzlaştırıcı

- [ ] 331. Tek birleştirme yolu: CLI ve Epic dağıtıcı da işçinin birleştiricisini kullanır
  - Kabul: Verilen `mdk-paralel` iki bağımsız story koşturur, olunca geçerler, beklenen ana dala `mdk-isci` ile aynı kurallarla (kilit, kirli ana kopyaya dokunmama, çıkış 10) alınırlar; Verilen `mdk-dagit birlestir`, olunca çalışır, beklenen aynı birleştirici ve kilit kullanılır; Verilen yok sayılan bağımlılık listesi, olunca kaynak taranır, beklenen tek yerde (`.mdk/bagla.json`, yoksa varsayılan) tanımlı olur
  - Ne: `mdk-isci.mjs:12-140`, `mdk-paralel.mjs:34-99`, `mdk-dagit.mjs:137-191`.
    - `mdk-isci.mjs`: `birlestirDeneme` ve `BAGLAR` dışa aktarılır.
    - `mdk-paralel.mjs` kendi worktree/birleştirme mantığı yerine `mdk-isci.mjs`'i çağırır.
    - `mdk-dagit.mjs` `birlestirIc` ortak kilidi kullanır.
  - Kapı: `node test/tek-birlestirici.test.mjs`
  - Bağlı: 330

- [ ] 332. Ana kopyada koşu yok: doğrudan çağrılan koşturucu da worktree'ye geçer
  - Kabul: Verilen ana kopyada `node mdk-adim.mjs N`, olunca çalışır, beklenen story `mdk-isci` yoluyla worktree'de koşar ve ana kopyadaki commit edilmemiş başka iş değişmez; Verilen worktree içinden çağrı (`MDK_PLAN_DOKUNMA=1`), olunca çalışır, beklenen yönlendirme olmaz; Verilen `MDK_ANA_KOPYA=1`, olunca çalışır, beklenen eski davranış sürer
  - Ne: `mdk-adim.mjs:100-125`, `mdk-rol.mjs:100-120`.
    - Giriş kontrolü ~20 satır: ana kopyada ve `MDK_PLAN_DOKUNMA` yoksa `mdk-isci.mjs <no>`'ya devreder, onun çıkış koduyla çıkar.
  - Kapı: `node test/ana-kopya-kosu-yok.test.mjs`
  - Bağlı: 331

- [ ] 333. Koşu kaydı ve uzlaştırıcı: yarıda kalan koşu bulunur ve toparlanır
  - Kabul: Verilen koşan story, olunca `.mdk-log/kosu/<no>.json` okunur, beklenen aşama, pid, worktree, dal ve son nabız görünür; Verilen süreci ölmüş bir koşu kaydı, olunca uzlaştırıcı çalışır, beklenen worktree silinir, "yarıda kaldı" olayı yazılır ve story yeniden "bekliyor" olur; Verilen yaşayan koşu, olunca uzlaştırıcı çalışır, beklenen dokunulmaz; Verilen uygulama açılır, olunca koşu yöneticisi başlar, beklenen uzlaştırıcı bir kez çalışır
  - Ne: Yeni `mdk-uzlas.mjs:1-120`, `mdk-isci.mjs:99-180`, `uygulama/kosu.mjs:82-130`.
    - `uzlastir(kok)`.
    - İşçi kayıt dosyasını açar, nabız yazar, işi bitince siler.
    - Koşu yöneticisi açılışta `uzlastir`'ı çağırır.
  - Kapı: `node test/mdk-uzlas.test.mjs`
  - Bağlı: 331

- [ ] 334. Bağımsızlık hesabına kapı dosyaları da girer
  - Kabul: Verilen iki story farklı kod ama aynı test dosyasına dokunuyor, olunca başlatılabilirlik hesaplanır, beklenen yalnız küçük numaralı başlar; Verilen kapısı `node -e` olan story, olunca hesaplanır, beklenen kapı yolu eklenmez; Verilen kapı `test/hepsi.mjs` içeriyor, olunca hesaplanır, beklenen story tekil olur; Verilen `- Ne:` satırının altındaki girintili satırlarda dosya yolu var, olunca hesaplanır, beklenen o yollar da sayılır
  - Ne: `mdk-bagimsiz.mjs:42-62`.
    - `storyDosyalari`: `- Kapı:` içindeki `node <yol>` yolları ve `- Ne:` altındaki girintili satırlardaki yollar da `dosyalar`'a eklenir.
  - Kapı: `node test/bagimsiz-kapi.test.mjs`

### Dilim 3 — YZ görev sözleşmeleri, önce kural

- [ ] 335. Görev sözleşmesi: YZ çağrısı şemalı, bütçeli ve yedekli olur
  - Kabul: Verilen geçerli JSON döndüren model, olunca görev çalışır, beklenen çıktı şemadan geçer ve "yz" aktörlü bir kayıt düşer; Verilen şemaya uymayan yanıt, olunca görev çalışır, beklenen modele hata listesiyle en çok 2 onarım isteği gider; Verilen onarımdan sonra da geçersiz, olunca görev sürer, beklenen sıradaki modele geçilir; Verilen tüm modeller tükenir ya da süre dolar, olunca görev biter, beklenen `{ ok: false, neden }` döner ve hiçbir durum değişmez
  - Ne: Yeni `mdk-gorev.mjs:1-200`.
    - `gorevCalistir({ ad, girdi, sema, modeller, onarim: 2, sure, kos })`.
    - Küçük şema doğrulayıcı: `type`, `required`, `enum`, `properties`, `items`.
    - Model çağrısı `mdk-ortak.mjs` `kos` ile yapılır, testte enjekte edilir.
    - Kayıt `.mdk-log/gorev.jsonl`'a gider.
  - Kapı: `node test/mdk-gorev.test.mjs` — sahte model ile 4 senaryo.

- [ ] 336. Başarısızlık nedeni önce kuralla bulunur
  - Kabul: Verilen kapı çıktısında `ERR_MODULE_NOT_FOUND`, olunca sınıflanır, beklenen "ortam" kuralla bulunur ve model çağrılmaz; Verilen SORUN.md "test mantıksız" diyor, olunca sınıflanır, beklenen "kapı yanlış" olur; Verilen `AssertionError`, olunca sınıflanır, beklenen "model zayıf" olur; Verilen hiçbir kurala uymayan çıktı, olunca sınıflanır, beklenen karar modeli `mdk-gorev` ile çağrılır ve sonuçta kaynak "yz" yazar; Verilen sınıflama yapıldı, olunca `kararmodel.jsonl`'a bakılır, beklenen `kaynak: kural|yz` alanı vardır
  - Ne: Yeni `mdk-sinif.mjs:1-90`, `mdk-karar.mjs:60-121`.
    - `basarisizlikSinifla({ kapiCikti, sorun, kod })` için kural tablosu.
    - `mdk-karar` önce kurala bakar, YZ'yi `gorevCalistir` ile çağırır.
  - Kapı: `node test/mdk-sinif.test.mjs`
  - Bağlı: 335

- [ ] 337. Panel yorumu önce kuralla sınıflanır
  - Kabul: Verilen yorum "tamamdır geliştir", olunca sınıflanır, beklenen "onay" kuralla bulunur; Verilen "hayır böyle olmaz", olunca sınıflanır, beklenen "red" olur; Verilen soru işaretiyle biten yorum, olunca sınıflanır, beklenen "soru" olur; Verilen belirsiz uzun yorum, olunca sınıflanır, beklenen model çağrılır; Verilen uyandırıcı yorum alır, olunca istem kurulur, beklenen sınıf ve kaynağı istemde yazar
  - Ne: `mdk-sinif.mjs:90-140`, `mdk-uyandir.mjs:62-74`.
    - `yorumSinifla` anahtar sözcük tablosu: Türkçe, `tr` küçük harf.
    - `yorumSinifi` önce kurala bakar.
  - Kapı: `node test/yorum-sinif.test.mjs`
  - Bağlı: 336

- [ ] 338. Hakem yerine senaryo eşleme: kapı her senaryoyu kapsıyorsa model çağrılmaz
  - Kabul: Verilen kapı dosyası tüm `// Senaryo N` etiketlerini içeriyor ve geçti, olunca story geçer, beklenen hakem modeli çağrılmaz ve `hakem.jsonl`'a `kaynak: senaryo, hukum: gecti` yazılır; Verilen iki senaryonun etiketi yok, olunca story geçer, beklenen hakem yalnız bu iki ölçüt için çağrılır; Verilen `- İncele: evet` olan story, olunca geçer, beklenen hakem eskisi gibi tüm ölçütlerle çağrılır
  - Ne: `mdk-adim.mjs:355-375`, `mdk-hakem.mjs:60-110`.
    - Hakem bloğu önce `mdk-senaryo.mjs` `kapsamDenetle` çağırır.
    - `mdk-hakem` isteğe bağlı `--olcutler 2,4` alır.
  - Kapı: `node test/hakem-senaryo.test.mjs`
  - Bağlı: 335

### Dilim 4 — Claude yalnız plan gönderir

- [ ] 339. Plan gönderme aracı: plan motora tipli bir taslak olarak gelir
  - Kabul: Verilen Claude ya da Antigravity MCP ile `mdk_plan_gonder` çağırır, olunca plan doğrulanır, beklenen "plan gönderildi" olayı yazılır, Epic "onay bekliyor" olur ve story'ler henüz PLAN'a yazılmaz; Verilen eksik Kabul ya da Kapı, olunca gönderilir, beklenen araç hatayla döner ve eksik alanı söyler; Verilen uygulamada "Planı onayla" ya da ExitPlanMode kancası, olunca onay gelir, beklenen motor gönderilmiş planı (numara kaydırmalı) yazar ve Epic "gelistirme" olur; Verilen onaydan sonra plan değişmiş (özet farklı), olunca onay gelir, beklenen reddedilir ve yeniden gönderme istenir
  - Ne: `mdk-mcp.mjs:16-80`, `mdk-motor.mjs:1-260`, `mdk-plan-kanca.mjs:30-70`.
    - Yeni `mdk_plan_gonder { epic, plan }` aracı.
    - Motorda `plan.gonderildi` (sha256 özeti) ve `plan.onaylandi` komutları. Doğrulama `mdk-epic.mjs` plan-onay ile ortak işlevden gelir; onu 326 dışa aktarmış olur.
    - Kanca, gönderilmiş plan varsa onu onaylar.
  - Kapı: `node test/plan-gonder.test.mjs`
  - Bağlı: 326

- [ ] 340. Koruma kancası: Claude durum dosyalarına ve süreç komutlarına doğrudan dokunamaz
  - Kabul: Verilen uygulamadaki Claude oturumu PLAN.md, `yapilacaklar.json` ya da `.mdk/olaylar.jsonl`'u düzenlemek ister, olunca araç çağrılır, beklenen kanca reddeder ve "mdk_plan_gonder kullan" der; Verilen Claude `mdk-epic.mjs gelistir|karar|plan-onay` ya da `git cherry-pick|reset --hard` çalıştırmak ister, olunca çağrılır, beklenen reddedilir; Verilen Claude test dosyası yazar ya da `mdk-epic durum` çalıştırır, olunca çağrılır, beklenen izin verilir; Verilen kanca ayarı, olunca oturum açılır, beklenen PostToolUse'un yanında PreToolUse da bulunur
  - Ne: Yeni `mdk-koruma.mjs:1-90`, `uygulama/terminal.mjs:55-65`.
    - stdin'den kanca JSON'u okunur; yasak yol ya da komut desenine uyan çağrıda çıkış 2 verilir, nedeni stderr'e yazılır.
    - `kancaAyarYaz`'a PreToolUse eklenir, eşleşme `Edit|Write|MultiEdit|Bash`.
  - Kapı: `node test/mdk-koruma.test.mjs`
  - Bağlı: 339

- [ ] 341. Epic sonu kendiliğinden: inceleme, sadelik raporu, arşiv ve pano tek adımda
  - Kabul: Verilen Epic'in son story'si birleşti, olunca motor Epic sonunu işler, beklenen sadelik raporu, pano "bitti" ve arşiv tek commit'te olur; Verilen planda `Görev inceleme:` var, olunca Epic biter, beklenen `mdk-incele` son story için arka planda kendiliğinden başlar ve sonucu olay olarak yazılır; Verilen inceleme uyumu 80'in altında, olunca sonuç gelir, beklenen Epic iç durumu "inceleme bekliyor" olur ve bekçi bunu bulgu olarak gösterir
  - Ne: `mdk-motor.mjs:190-260`, `mdk-fsm.mjs:1-200`.
    - Motora `epicSonu` dalı eklenir; `mdk-sadelik.mjs` `epicSonu` ve ayrık süreçte `mdk-incele.mjs` kullanılır.
    - `mdk-fsm.mjs`'te `inceleme_bekliyor` geçişleri olur.
  - Kapı: `node test/epic-sonu-motor.test.mjs`
  - Bağlı: 327, 328

### Dilim 5 — PLAN.md tam izdüşüm, otonom döngü, standart bekçisi

- [ ] 342. PLAN.md tamamen olaylardan üretilir
  - Kabul: Verilen göç edilmiş proje, olunca PLAN.md olaylardan yeniden üretilir, beklenen bugünkü dosyayla bayt bayt aynı olur ve Epic dışı bölümler (baş kısım, "Karar notu", "Süreç", "Sonraki iyileştirmeler") yerinde ve aynı sırada kalır; Verilen PLAN.md elle değiştirildi, olunca bekçi çalışır, beklenen fark "elle düzenleme" olarak gösterilir ve `--duzelt` olaylardaki hâle döndürür; Verilen yeni story'ler onaylandı, olunca PLAN.md üretilir, beklenen story metni olaydaki metinle aynı olur
  - Ne: `mdk-izdusum.mjs:170-330`, `mdk-motor.mjs:1-120`.
    - `planUret(durum)`.
    - Göç olayları her bölümün ham metnini ve sırasını taşır (`ilklendir` genişler).
    - Baş kısım `ayar.degisti`, story blokları `plan.onaylandi` olayından gelir.
  - Kapı: `node test/plan-uret.test.mjs` — gerçek `PLAN.md`'nin geçici kopyasıyla gidiş-dönüş eşitliği sınanır.
  - Bağlı: 330, 339

- [ ] 343. Otonom döngü: onaylanan plan kendiliğinden koşar
  - Kabul: Verilen "Otomatik koşu" açık ve bir plan onaylandı, olunca motor olayı yazar, beklenen uygulama "Koştur"a basılmadan story'leri sıraya alır; Verilen kota doldu (çıkış 6), olunca döngü sürer, beklenen yeni koşu başlamaz ve açılış saatinde kendiliğinden devam eder; Verilen story eskale oldu (çıkış 2), olunca döngü sürer, beklenen o Epic durur ve diğer Epic'ler sürer; Verilen ayar kapalı, olunca plan onaylanır, beklenen hiçbir şey kendiliğinden başlamaz
  - Ne: `uygulama/kosu.mjs:290-379`, `uygulama/ayar.mjs:1-60`.
    - Olay günlüğü izlenir (`fs.watch`, yoksa 5 sn yoklama).
    - `plan.onaylandi` gelince ayar açıksa `kostur`, Epic'in story'leriyle çağrılır.
    - Ayar `otomatikKosu` adıyla tutulur.
  - Kapı: `node test/uygulama-otonom.test.mjs`
  - Bağlı: 333, 341

- [ ] 344. Kod standardı bekçisi: kurallar kodla denetlenir
  - Kabul: Verilen bir koşu dış paket import eden dosya ekledi, olunca kapı sonrası denetim çalışır, beklenen deneme başarısız olur ve ihlal yürütücüye ipucu olarak gider; Verilen yeni döngüsel import, olunca denetlenir, beklenen döngüdeki dosyalar sırayla söylenir; Verilen bir dosya `standart.json`'daki satır tavanını ilk kez aştı, olunca denetlenir, beklenen ihlal olur, ama taban çizgisinde zaten aşkın olan dosya yalnız büyüdüyse uyarı olur; Verilen katman kuralı (ör. `panel/` → `uygulama/` yasak), olunca ihlal eden import eklenir, beklenen ihlal olur; Verilen makinede `sg` (ast-grep) kurulu ve `kurallar/*.yml` var, olunca denetlenir, beklenen bulguları da eklenir, kurulu değilse sessizce atlanır
  - Ne: Yeni `mdk-standart.mjs:1-200`, yeni `standart.json:1-30`, `mdk-adim.mjs:320-332`.
    - Kapı sonrası regresyondan sonra koşar; ihlalde `neden='standart'` olur.
    - `mdk-bekci.mjs` de standardı çağırır.
  - Kapı: `node test/mdk-standart.test.mjs`
  - Bağlı: 330

- [ ] 345. Epic ekranında deterministiklik satırı: YZ payı ve bekçi bulguları tek bakışta
  - Kabul: Verilen Epic'in olayları var, olunca Epic açılır, beklenen sağ bölmede sadelik satırının altında "kod %N · insan %M · YZ %K" satırı görünür; Verilen bekçi bulgusu var, olunca Epic açılır, beklenen satırda uyarı rozeti ve bulgu sayısı görünür; Verilen olay günlüğü yok, olunca Epic açılır, beklenen satır hiç çizilmez; Verilen açık ya da koyu tema, olunca bakılır, beklenen iki temada da okunur
  - Ne: `uygulama/ekran/epic.mjs:223-260`, `uygulama/ekran/stil.css`.
    - Yeni saf `deterministikSatiriHtml(ozet)`, `sadelikSatiriHtml` kalıbıyla.
    - Özet, çağıran yerde `mdk-bekci.mjs` `denetle`'den alınır.
    - `.deterministik` kuralı yalnız var olan jetonları kullanır.
  - Kapı: `node test/uygulama-deterministik-satir.test.mjs`
  - İncele: evet
  - Bağlı: 324
