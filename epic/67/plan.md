# Epic 67: Arayüz Web Awesome bileşenleriyle, akıcı UI

## Bağlam
Kaynak: yapılacaklar #16 (`epic/67/is.md`). İstek: arayüzün tamamı Web Awesome bileşenleriyle (shoelace-style/webawesome) yapılsın ve kullanıcı deneyimi akıcı olsun. `mdk-epic.mjs durum`: Epic 67 analizde, sıradaki hamle story yazmak.

Kullanıcı kararları (2026-12-06):
- **Kapsam:** yalnız masaüstü uygulaması (`uygulama/ekran/*`). Tarayıcı paneli (`panel/`) donduruldu, ona dokunulmaz.
- **Görünüm:** açık ve koyu tema arasında seçim olacak. Varsayılan koyu tema ve turuncu vurgu (#d97757, Figma "mdk paneli") kalır.
- **Akıcılık:** yükleme ve geri bildirim, titremesiz yenileme, geçiş animasyonları. Klavye kısayolları kapsam dışı.
- **Yürütücü:** Claude ve Antigravity sırayla çalışır. 274 Claude, 275 Antigravity, 276 Claude, 277 Antigravity, 278 Claude.

Keşif (bugünkü durum):
- Ekranlar saf HTML üreten işlevler (`pano.mjs`, `epic.mjs`, `menu.mjs`, `modeller.mjs`, `depo.mjs`, `arastirma.mjs`, `persona.mjs`) ve bağlayıcı `ekran.mjs` (354 satır). Hepsi yerel `<button>`, `<input>`, `<textarea>`, `<details>` ve `<select>` kullanıyor. Stil `stil.css` içinde ve yalnız koyu renk değerleri var.
- Her canlı olayda bölmeler `innerHTML` ile baştan çiziliyor (`ekran.mjs:85-105, 141-146, 221`). Bu da kaydırma yerinin, odağın ve açık `<details>` bölümlerinin kaybolmasına yol açıyor.
- Uygulamada zaten npm bağımlılığı var (xterm). Bağımlılık `../node_modules/...` yolundan yükleniyor ve `ekran.mjs` Node testlerinde içe aktarılabilsin diye tembel yükleniyor. CSP: `default-src 'self'`.
- Web Awesome paketi `@awesome.me/webawesome@3.15.0` (MIT):
  - `dist/` kurulumu `lit` gibi çıplak adlarla içe aktarıyor, bu yüzden `file://` altında çalışmaz. **`dist-cdn/` kendi başına çalışır** ve yükleyicisi `dist-cdn/webawesome.loader.js`.
  - Stiller yerel (`dist-cdn/styles/webawesome.css`, uzak `@import` yok).
  - **`wa-icon`'un varsayılan kütüphanesi `ka-f.fontawesome.com`'dan indiriyor.** Bu yüzden yalnız `library="system"` simgeleri kullanılır ya da hiç simge kullanılmaz.
- **Testler yerel etiketlere bağlı.** Bu testlerdeki düzenli ifade ve seçiciler etiket adını arıyor (`<button\b…`, `<(?:textarea|input)\b`, `#sag button[data-etki]`, `textarea[name="metin"]`, sahte DOM'da `querySelectorAll('button'|'details')`):
  - `uygulama-epic-karar`, `uygulama-depo`, `uygulama-arastirma`, `uygulama-epic`, `uygulama-pano`, `uygulama-ekran(-e2e)`, `uygulama-istek-e2e`, `uygulama-kosu-ekran`, `uygulama-terminal-e2e`, `uygulama-etki-iframe`, `uygulama-oturum-e2e`, `uygulama-modeller`, `uygulama-persona`.
  - Yürütücü `test/`'e dokunamaz. Bu yüzden her story'nin plan commit'inde **planlayıcı** o story'nin dokunduğu ekranın testlerindeki seçicileri etiketten bağımsız yapar: `(?:wa-)?button`, `[data-etki]`, `(?:wa-)?textarea`, `button, wa-button`. Story 273'te de böyle yapılmıştı. Gevşetilen test hem eski hem yeni işaretlemede geçmeli, yoksa ön regresyon kırmızı olur.

## Yürütme
1. Planı onaylayınca uygulama story'leri PLAN.md'ye yazar (`plan-onay`), Epic geliştirmeye geçer.
2. **274'ün plan commit'i (planlayıcı):**
   - `cd uygulama && npm install @awesome.me/webawesome@3.15.0`. Paket `dependencies`'e yazılır, electron-builder onu pakete koyar. Yürütücü ağa çıkmaz.
   - `test/uygulama-wa-e2e.test.mjs` kapısı yazılır, kod yokken kırmızı olduğu görülür, commit edilir.
   - Sonra `node mdk-rol.mjs kodcu 274`.
3. **Antigravity sırası (275, 277):**
   - Planlayıcı önce ilgili testlerdeki seçicileri gevşetir, hızlı regresyonun yeşil olduğunu görür ve commit eder.
   - Sonra `MDK_ANA=antigravity node mdk-adim.mjs <no>`. Kapıyı ve kodu agy yazar.
4. **Claude sırası (276, 278):** önce seçiciler gevşetilir. Sonra planlayıcı kapıyı yazar, kırmızı olduğunu görür ve commit eder. Kodu `node mdk-rol.mjs kodcu <no>` yazar.
5. Her kapıda her senaryo `Senaryo N` etiketiyle yer alır (senaryo kapsamı denetimi). Kapılar yalnız kaynak metni arayan denetim değil, davranış denetimi olur.

## Story'ler

- [ ] 274. Web Awesome altyapısı ve açık/koyu tema
  - Kabul: Verilen uygulama açılır, olunca pencere yüklenir, beklenen Web Awesome bileşenleri tanımlı olur ve konsolda hiç hata çıkmaz; Verilen uygulama açık, olunca Pano ve bir Epic gezilir, beklenen yerel dosyalar ve 127.0.0.1 dışında hiçbir adrese istek gitmez; Verilen hiç tema seçilmemiş, olunca uygulama ilk kez açılır, beklenen koyu tema ve turuncu vurgu görünür (bugünkü renkler); Verilen koyu tema açık, olunca durum çubuğundaki tema düğmesine basılır, beklenen zemin, metin, kenarlar ve bileşenler birlikte açık temaya geçer (terminal koyu kalır); Verilen açık tema seçildi, olunca uygulama kapatılıp yeniden açılır, beklenen açık tema korunur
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

- [ ] 275. Pano ve menü Web Awesome ile: yükleme, bildirim, titremesiz yenileme
  - Kabul: Verilen Pano açık, olunca ekrana bakılır, beklenen istek kutusu, düğme ve kartlar Web Awesome bileşenleriyle (giriş kutusu, düğme, kart) çizilir; Verilen istek kutusuna bir iş yazılıp "Plan modunda başlat"a basılır, olunca gönderim sürer, beklenen düğme "yükleniyor" görünür ve ikinci kez basılamaz, bitince yeşil "Epic N oluşturuldu" bildirimi görünür; Verilen gönderim hata verdi, olunca sonuç döner, beklenen hata kırmızı bir uyarı kutusunda görünür ve kutudaki metin silinmez; Verilen veri değişmeden canlı güncelleme gelir, olunca bölmeler yenilenir, beklenen sol liste, kartlar ve durum çubuğu yeniden çizilmez, kaydırma yeri ve odak yerinde kalır; Verilen veri ilk kez yükleniyor, olunca Pano açılır, beklenen kartların yerinde iskelet görünür ve veri gelince yerini gerçek içerik alır; Verilen menüden bir ekran seçilir, olunca ekran açılır, beklenen menü düğmeleri Web Awesome düğmesidir ve seçili olan vurgulanır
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
  - Not: Yürütücü Antigravity (`MDK_ANA=antigravity`). Planlayıcı plan commit'inde `uygulama-pano`, `uygulama-ekran`, `uygulama-ekran-e2e`, `uygulama-istek-e2e` ve `uygulama-depo` (menü düzenli ifadesi `<button\b…data-ekran`) testlerindeki seçicileri etiketten bağımsız yapar.

- [ ] 276. Epic ekranı Web Awesome ile: düğmeler, metin alanları, katlanır bölümler, geri bildirim
  - Kabul: Verilen bir Epic açılır, olunca sağ bölmeye bakılır, beklenen aşamalar rozet, story'ler kart, düğmeler Web Awesome düğmesi olarak görünür; Verilen onay bekleyen story'de "Kabul onayla"ya basılır, olunca gönderim sürer, beklenen düğme "yükleniyor" görünür, bitince story onaylı görünür ve yeşil bir bildirim çıkar; Verilen Epic'e yorum yazılıp gönderilir, olunca kaydedilir, beklenen yorum kutusu boşalır ve "kaydedildi" bildirimi görünür; Verilen analizdeki Epic'te ret notu yazılıp "Reddet"e basılır, olunca gönderilir, beklenen not Epic iş dosyasına bugünkü gibi eklenir; Verilen iş dosyası ya da tartışma katlanır bölümü açık, olunca canlı güncelleme gelir, beklenen bölüm açık kalır; Verilen bir story koşuyor, olunca canlı güncelleme gelir, beklenen terminal yeniden bağlanmaz ve story'nin "Koştur" düğmesi "yükleniyor" görünür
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

- [ ] 277. Modeller, Depo, Araştırma ve Personalar ekranları Web Awesome ile
  - Kabul: Verilen Modeller ekranı açık, olunca bir görevin modeli değiştirilir, beklenen seçim Web Awesome açılır listesiyle yapılır ve PLAN'a bugünkü gibi yazılır; Verilen Depo ekranı açık, olunca "Testleri çalıştır"a basılır, beklenen düğme test bitene kadar "yükleniyor" görünür ve sonuç geçti/kaldı rozetiyle gösterilir; Verilen Araştırma ekranı açık, olunca "Tara"ya basılır, beklenen düğme taranırken "yükleniyor" görünür ve işaret düğmeleri Web Awesome düğmesidir; Verilen Personalar ekranı açık, olunca yeni persona formu doldurulup eklenir, beklenen alanlar Web Awesome giriş ve metin alanıdır, zorunlu alan boşsa gönderilmez ve eklenen persona listede görünür; Verilen bu ekranlardan birinde veri alınamadı, olunca ekran açılır, beklenen hata kırmızı bir uyarı kutusunda görünür
  - Ne:
    - `uygulama/ekran/modeller.mjs:41-75`: `<select class="gorev-model">` `<wa-select>` + `<wa-option>` olur, `change` dinleyicisi aynı kalır. Model satırı düğmeleri `wa-button` olur.
    - `uygulama/ekran/depo.mjs:16-80`: "Testleri çalıştır" `wa-button` olur ve koşu sırasında `loading` gösterir. Sonuç `wa-badge` ile gösterilir.
    - `uygulama/ekran/arastirma.mjs:18-70`: "Tara" ve işaret düğmeleri `wa-button` olur. Eski araştırma `wa-details` olur.
    - `uygulama/ekran/persona.mjs:8-40`: `wa-input`, `wa-textarea` (`required` korunur) ve `wa-button` kullanılır.
    - Dört dosyada da "Veri alınamadı" iletisi `wa-callout variant="danger"` olur.
  - Kapı: `node test/uygulama-ekranlar-wa.test.mjs` (agy yazar). Saf HTML üreticileri ve sahte DOM'la bağlama sınanır. Her senaryo `Senaryo N` etiketli.
  - Not: Yürütücü Antigravity. Planlayıcı plan commit'inde `uygulama-modeller`, `uygulama-depo`, `uygulama-arastirma` (sahte DOM seçicileri `button, wa-button` ve `details, wa-details`) ve `uygulama-persona` testlerindeki seçicileri etiketten bağımsız yapar.

- [ ] 278. Ekran geçişleri yumuşar, "hareketi azalt" ayarına uyar
  - Kabul: Verilen Pano açık, olunca menüden başka bir ekrana ya da bir Epic'e geçilir, beklenen orta ve sağ bölme kısa ve yumuşak bir geçişle (yaklaşık 180 ms) değişir; Verilen sistemde "hareketi azalt" açık, olunca ekran değişir, beklenen geçiş oynamaz ve içerik hemen değişir; Verilen bir geçiş sürüyor, olunca kullanıcı hızlıca başka bir ekrana basar, beklenen son seçilen ekran açılır ve eski içerik görünmez; Verilen canlı güncelleme gelir, olunca bölmeler yenilenir, beklenen geçiş oynamaz (yalnız kullanıcı ekran değiştirince oynar)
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

## Doğrulama
- Her story'de koşturucu ön regresyon, adım kapısı ve kapı sonrası hızlı regresyonu koşturur.
- UI story'lerinde (274-278) yalnız kapıya güvenilmez:
  - Planlayıcı gerçek pencerede `npm start --prefix uygulama` ile CDP `Page.captureScreenshot` alır. Bu, koyu ve açık temada, Pano, Epic ve diğer dört ekranda yapılır.
  - Bozuk ya da tanımsız bileşen (`:not(:defined)`), simge eksikliği ya da CSP hatası aranır.
- Paketli uygulama: `test/uygulama-paket.test.mjs` yeşil kalmalı. `npm run paket` ile `.dmg` içinde `node_modules/@awesome.me/webawesome/dist-cdn` bulunmalı.
- Epic sonunda `node mdk-incele.mjs 278`, push öncesi tam `node test/hepsi.mjs` yeşil olmalı.

## Hazır çözüm
- **Aranan:** masaüstü uygulamasının bütün denetimlerini (düğme, giriş, metin alanı, açılır liste, katlanır bölüm, rozet, kart, iskelet, uyarı) hazır, temalı ve erişilebilir bileşenlerle değiştirmek; açık/koyu tema ve yumuşak geçişler.
- **Bulunan:**
  - Web Awesome 3.15.0 (`@awesome.me/webawesome`, MIT, Shoelace'in devamı). `dist-cdn/` kendi başına `file://` altında çalışır. Yükleyici (`webawesome.loader.js`) sayfadaki `wa-*` öğelerini görünce bileşenleri kendiliğinden yükler. `wa-dark`/`wa-light` sınıfları ve `--wa-*` jetonları temayı verir.
  - Geçiş için Chromium'un yerleşik View Transitions API'si yeterli, ek kütüphane gerekmez.
  - Titremesiz yenileme için morphdom gibi bir kütüphane yerine 10 satırlık "aynıysa yazma" yardımcısı yeter, çünkü bölmeler zaten saf HTML üreticilerinden geliyor.
- **Neden tek başına yetmez:**
  - Ekranların HTML üreticileri ve testleri yerel etiketlere bağlı. Bileşenler hazır, ama işaretlemenin taşınması, değerlerin okunması (`wa-input.value`), yükleme durumları ve test seçicilerinin gevşetilmesi bize özgü.
  - Varsayılan simge kütüphanesi CDN'e çıktığı için yalnız `system` simgeleri kullanılır.
