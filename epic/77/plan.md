# Epic 76 düzeltmeleri — çekmece, belge ve süreç açıkları

## Bağlam

Epic 76'nın üç story'si (349 çekmece, 350 Epic belgesi, 351 gönderilen plan) kapılardan geçti. Diff incelemesinde kapıların yakalamadığı altı sorun çıktı.

Arayüz sorunları:
1. **"Planı onayla" düğmesi uygulamada hiç görünmüyor.** `uygulama/ekran/ekran.mjs:282` `plan` nesnesine `/api/epic` yanıtındaki `gonderilen` alanını aktarmıyor. 351'in kapısı `planBolumuHtml`'i doğrudan test ettiği için bu kaçtı.
2. **Sürükleme tutamağı yanlış yerde.** Çekmecenin sol kenarında dikey bir şerit olması gerekirken, başlığın altında 6px'lik yatay bir çubuk olarak duruyor (`stil.css` `.cekmece-tutamak`).
3. **Çekmece 40px'e daraltılınca içerik taşıyor.** Başlık metni, iş dosyası ve terminal görünür kalıyor; düğme hep "Daralt" yazıyor.
4. **Tartışma çözüm özeti iki kez görünüyor.** Özet hem "Çözüm" bölümünde hem karar kutusunda (`epicKararHtml`) çiziliyor.
5. **Belgedeki "Büyüt" krokiyi dar çekmeceye açıyor.** `ekran.mjs:422` `data-etki` tıklaması `#orta`'yı, yani epic kipinde çekmeceyi değiştiriyor.

Süreç açıkları:
6. **Krokiyi Epic'e bağlayamıyorum.** `- Etki:` satırını yazacak bir motor komutu yok; koruma da PLAN.md'nin doğrudan düzenlenmesini engelliyor. Bu yüzden `etki/epic-76-cekmece.html` Epic'e bağlanamadı.
7. **Worktree'de üretilen kapı devirde kayboluyor.** `mdk-isci.mjs:186` worktree'yi `-B` ile `HEAD`'den açtığı için kapı commit'i kayboluyor. Sonuçta `mdk-rol kodcu` devri kapıyı bulamıyor; 350'de kapıyı elle `main`'e almak zorunda kaldım.

## Senaryolar

1. Verilen bir Epic'in `plan-gonderilen.md`'si var, olunca uygulamada Epic açılır, beklenen "Gönderilen plan" kartları ve "Planı onayla" düğmesi görünür.
2. Verilen epic kipi, olunca kullanıcı çekmecenin sol kenarındaki dikey tutamağı sürükler, beklenen çekmece genişliği değişir.
3. Verilen epic kipi, olunca "Daralt"a basılır, beklenen terminal, iş dosyası ve başlık metni gizlenir, düğme "Aç" olur. Tekrar basınca hepsi geri gelir ve düğme yine "Daralt" olur.
4. Verilen tartışmalı bir Epic, olunca belge çizilir, beklenen "Tartışma özeti" belgede tek kez görünür (Çözüm bölümünde).
5. Verilen belgede kroki var, olunca "Büyüt"e basılır, beklenen kroki belge içinde büyür (tek sütun, yüksek iframe). Çekmece ve terminal yerinde kalır, ikinci basış eski hâline döndürür.
6. Verilen `etki/x.html` dosyası var, olunca `node mdk-epic.mjs etki <no> etki/x.html` çalışır, beklenen Epic bloğuna `- Etki: etki/x.html` yazılır ve `etki_eklendi` olayı oluşur. Yol `etki/*.html` değilse ya da dosya yoksa çıkış 1 olur ve PLAN.md değişmez.
7. Verilen `mdk/<no>` dalında `HEAD`'de olmayan "adım <no> kapısı:" commit'i var, olunca `mdk-isci` aynı story için yeni worktree açar, beklenen kapı dosyası yeni worktree'de bulunur.

## Story'ler

- [ ] 352. Epic ekranı düzeltmeleri: plan onay düğmesi bağlanır, çekmece tutamağı ve daraltma, tek tartışma özeti, belge içi Büyüt
  - Kabul: Verilen `/api/epic` yanıtında `gonderilen.yapi` var, olunca `ekraniKur` ile Epic açılır, beklenen `#sag` içinde `data-plan-onay` düğmesi olur.
  - Kabul: Verilen epic kipi, olunca `data-cekmece="daralt"` tıklanır, beklenen düğme metni "Aç" ve `aria-expanded="false"` olur. İkinci tıklamada "Daralt" ve `aria-expanded="true"` olur.
  - Kabul: Verilen tartışmalı Epic, olunca ekran çizilir, beklenen `#sag` içinde "Tartışma özeti" metni tam bir kez geçer. `epicKararHtml(epik, tartisma)` varsayılan çağrıda özeti yine çizer; bu, `uygulama-epic-karar.test.mjs` uyumluluğu için korunur.
  - Kabul: Verilen belgede `section[data-bolum="etki"]` içindeki `data-etki` düğmesi, olunca tıklanır, beklenen `.belge-kroki` `buyuk` sınıfını alır ve `#orta` içeriği değişmez. Karar kutusundaki `data-etki` düğmesi bugünkü gibi davranmaya devam eder.
  - Ne:
    - `uygulama/ekran/ekran.mjs:282`: `plan` nesnesine `gonderilen: epicDetay?.gonderilen ?? null` eklenir.
    - `ekran.mjs:280`: `epicKararHtml` çağrısına `{ ozet: false }` geçilir.
    - `ekran.mjs:63`: daralt düğmesine `aria-expanded="true"` eklenir.
    - `ekran.mjs` `cekmeceDaralt` (~125-133): düğme metni ve `aria-expanded` güncellenir; açılışta `cekmeceSinifUygula` da aynı etiketi yazar.
    - `ekran.mjs:422-428`: `hedef.closest('.belge-bolum')` doluysa en yakın `.belge-kroki` için `buyuk` sınıfı açılıp kapanır, sonra çıkılır.
    - `uygulama/ekran/epic.mjs:110-130`: `epicKararHtml(epik, tartisma, { ozet = true } = {})`; `ozet` false ise özet çizilmez.
    - `uygulama/ekran/stil.css:106-115`:
      - `.cekmece-tutamak { position:absolute; left:0; top:0; bottom:0; width:6px; height:auto; cursor:ew-resize; z-index:3 }`
      - `.cekmece-kapali #orta .is-katla, .cekmece-kapali #terminal-kap, .cekmece-kapali .cekmece-baslik span { display:none }`
      - `.cekmece-kapali .cekmece-baslik { writing-mode: vertical-rl }`
      - `.belge-kroki.buyuk { grid-template-columns: 1fr } .belge-kroki.buyuk iframe { height: 70vh }`
  - Kapı: `node test/uygulama-epic-duzelt.test.mjs`. `test/uygulama-ekran.test.mjs` `sahte()` kalıbıyla `ekraniKur` kurulur ve sahte `api` `/api/epic` için `gonderilen.yapi` (1 story) ve 1 turlu `tartisma.cozum` döndürür. Şunlar denetlenir:
    - `#sag.innerHTML` içinde `data-plan-onay` var.
    - "Tartışma özeti" tam bir kez geçiyor.
    - Daralt tıklamasıyla düğme metni ve `aria-expanded` Aç/false ↔ Daralt/true arasında geçiyor.
    - Belge içi `data-etki` tıklamasından sonra `#orta.innerHTML` değişmiyor ve `.belge-kroki` `classList`'inde `buyuk` var.
    - `epicKararHtml(epik, tartisma)` özeti içeriyor, `epicKararHtml(epik, tartisma, {ozet:false})` içermiyor.
  - İncele: evet

- [ ] 353. Motor komutu: `mdk-epic.mjs etki <no> <yol>` Epic'e etki krokisini bağlar
  - Kabul: Verilen PLAN.md'de Epic 5 ve diskte `etki/k.html` var, olunca `node mdk-epic.mjs etki 5 etki/k.html` çalışır, beklenen çıkış 0 olur, Epic 5 bloğunda `- Etki: etki/k.html` satırı bulunur ve `.mdk/olaylar.jsonl`'a `etki_eklendi` olayı eklenir.
  - Kabul: Verilen yol `etki/` altında `.html` değil (ör. `../x.html`, `etki/k.txt`) ya da dosya yok, olunca komut çalışır, beklenen çıkış 0'dan farklı olur ve PLAN.md değişmez.
  - Ne: `mdk-epic.mjs:402-422` içindeki `figma` dalının kopyası olarak `etki` dalı yazılır. Doğrulama: `^etki/[^/]+\.html$` ve `existsSync`. Ardından `setField(plan, no, 'Etki', yol)` ve `olayYaz(no, 'etki', olay, yeni)` çağrılır. Kullanım metnine eklenir. `mdk-fsm.mjs:35` yanına `etki_eklendi: null` eklenir.
  - Kapı: `node test/mdk-epic-etki.test.mjs`. `test/yardim.mjs` kalıbıyla geçici bir git deposu kurulur (PLAN.md'de `## Epic 5 — X` / `- Durum: analiz`, `etki/k.html`, `motor ilklendir`). Komut alt süreçle koşulur ve şunlar denetlenir: geçerli yolda PLAN.md'deki satır ve olay türü; `../x.html`, `etki/k.txt` ve olmayan dosyada çıkış ≠ 0 ve PLAN.md'nin değişmemesi.

- [ ] 354. İşçi worktree'si dalın kapı commit'ini korur: kodcu devri kapıyı bulur
  - Bağlı: 352, 353
  - Kabul: Verilen `mdk/<no>` dalında `HEAD`'den sonra "adım <no> kapısı:" ile başlayan bir commit var ve ana kopyada kapı dosyası yok, olunca `mdk-isci` aynı story için worktree açar, beklenen kapı dosyası yeni worktree'de bulunur. Ana kopyada dosya zaten varsa hiçbir şey taşınmaz.
  - Ne: `mdk-isci.mjs:183-188`. `worktree add -B`'den önce `git log HEAD..<dal> --format=%H --grep "^adım <no> kapısı:"` ile commit bulunur (dal yoksa atlanır). Worktree açıldıktan sonra `git -C <wt> cherry-pick <sha>` uygulanır. Başarısız olursa uyarı basılır ve worktree temiz bırakılır (`cherry-pick --abort`); koşu kapıyı yeniden üretir.
  - Kapı: `node test/mdk-isci-kapi-koru.test.mjs`. Geçici bir depoda `mdk/7` dalına "adım 7 kapısı: test/k7.test.mjs" commit'i atılır, ana dal geride kalır. `mdk-isci.mjs`'in dışa aktarılan worktree hazırlama işlevi çağrılır; dışa aktarım yoksa `MDK_ISCI_YALNIZ_HAZIRLA=1` ortam bayrağıyla yalnız hazırlayıp çıkacak şekilde alt süreçle koşulur. Şunlar denetlenir: worktree'de `test/k7.test.mjs` var; ana kopyada dosya varken kopyalama yapılmıyor.

## Hazır çözüm

- **352:** Belge içi "Büyüt" çekmeceye dokunmaz, yalnız `.belge-kroki`'ye sınıf ekler. `uygulama-etki-iframe` e2e testinin kullandığı karar kutusu düğmesi bugünkü gibi `#orta`'yı değiştirmeye devam eder. `epicKararHtml`'in yeni seçeneği varsayılan olarak eski davranışı korur, böylece `uygulama-epic-karar.test.mjs` yeşil kalır.
- **353:** `figma` komutunun kalıbı (`motorHazir` → `setField` → `olayYaz`) olduğu gibi yeniden kullanılır. Koruma kancası yalnız `gelistir|karar|plan-onay`'ı engellediği için `etki` komutu planlayıcı oturumundan çalışabilir. Story geçince ilk iş `node mdk-epic.mjs etki 76 etki/epic-76-cekmece.html` olur.
- **354:** Sorun yalnız kodcu devrinde ortaya çıkıyor, çünkü `mdk-adim` kapıyı her koşuda zaten yeniden üretiyor. Kapı commit'i dalda duruyorsa onu taşımak, kapıyı elle `main`'e almaktan daha temiz bir çözüm.
- **Sıra:** 352 ile 353 farklı dosyalara dokunduğu için `mdk-paralel.mjs 352 353` ile birlikte koşar. 354 en sona kalır, çünkü koşturucunun kendisini değiştiriyor.
- **Doğrulama:** Son story'den sonra tam `node test/hepsi.mjs` koşulur. Ardından uygulama açılıp Epic 76 ekranının görüntüsü alınır: tutamak, daraltma, belge içi Büyüt.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yok; Daralt düğmesi yalnız Aç/Daralt etiketi alır)
- Kod: dosya 6, satır ~200, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: Yeni ekran ya da kavram yok. Her düzeltme mevcut bir parçayı yeniden kullanıyor: `figma` komut kalıbı, `epicKararHtml`'in tek bayrağı, CSS sınıfı. Kapıyı elle `main`'e alma ihtiyacı ortadan kalkıyor.
