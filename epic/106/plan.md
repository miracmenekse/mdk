# Epic 106 — Pano'dan genel proje sohbeti (gömülü Claude terminali)

## Bağlam
Kullanıcı (yapılacaklar #43) Pano'dan, tek bir Epic'e bağlı olmayan, tüm Epic'leri ve projeyi konuşabileceği bir Claude sohbeti istiyor. Uygulamada Epic başına gömülü terminal zaten var:
- `uygulama/terminal.mjs` `terminalYoneticisi`: anahtar = `String(epic)`, node-pty ile `claude` başlatır, oturum kimliğini `epic/<anahtar>/oturum.json`'a yazar (`.gitignore`'da `epic/*/oturum.json` var), `--settings` ile plan kancaları + `mdk-koruma.mjs` kancası verir.
- `uygulama/ana.mjs` IPC (`terminal:ac|yaz|boyut|tampon|durdur`) anahtardan bağımsız; değişmez.
- `uygulama/ekran/terminal-ekran.mjs` `terminalBagla({ kap, mdk, epic })` xterm'i bağlar, dönüşte tampondan yeniden yazar; değişmez.

Kullanıcı kararları: uygulama içinde gömülü terminal; normal kip + koruma kancası (PLAN.md ve `gelistir|karar|plan-onay` yine engelli); oturum kaldığı yerden sürer, "Yeni sohbet" sıfırdan başlatır.

Yaklaşım: aynı yöneticide ayrılmış `genel` anahtarı. Oturum `epic/genel/oturum.json`'da durur (mevcut kod yolu + gitignore; ağaç kirlenmez; `epic/` klasörünü sayan kod yok). Yalnız iki fark: `genel` için ExitPlanMode plan kancaları yazılmaz (planı PLAN.md'ye işlemesin), devam ederken açılış istemi yeniden gönderilmez.

## Senaryolar
1. Verilen boş proje, olunca `ac({ epic: 'genel', istem, kip: 'normal' })`, beklenen claude `--permission-mode` olmadan, `--session-id <yeni>` ve istem son argümanla başlar, `epic/genel/oturum.json` yazılır.
2. Verilen genel açılış, olunca `--settings` dosyası okunur, beklenen yalnız `Edit|Write|MultiEdit|Bash` → `mdk-koruma.mjs` kancası var, ExitPlanMode Pre/Post kancası yok; Epic 7 açılışında plan kancaları aynen sürer.
3. Verilen kayıtlı genel oturum, olunca `ac({ epic: 'genel', devam: true, istem })`, beklenen `--resume <kayıtlı>` ve istem eklenmez; kayıt yoksa yeni `--session-id` + istem.
4. Verilen Pano, olunca "Proje sohbeti" tıklanır, beklenen orta bölmede `genel` anahtarlı `#terminal-kap` kurulur; sağda "Oturumu aç" ve "Yeni sohbet".
5. Verilen sohbet ekranı, olunca "Oturumu aç", beklenen `terminal.ac({ epic: 'genel', devam: true, kip: 'normal', istem })`; istemde `node mdk-epic.mjs durum` geçer.
6. Verilen açık genel oturum, olunca "Yeni sohbet", beklenen önce `terminal.durdur({ epic: 'genel' })` sonra `ac` `devam: false` ile; Pano'ya dönüp sohbete gelince `ac` yeniden çağrılmaz.

## Story'ler

- [ ] 389. Terminal yöneticisi Epic'ten bağımsız "genel" proje oturumu açar
  - Kabul: Verilen boş proje, olunca `ac({ epic: 'genel', istem, kip: 'normal' })` çağrılır, beklenen claude argümanlarında `--permission-mode` yok, `--session-id <yeni kimlik>` var, istem son argüman ve `epic/genel/oturum.json` `{ oturum: <kimlik> }` içerir; Verilen genel açılış, olunca `--settings` ile verilen JSON okunur, beklenen PreToolUse'da yalnız `Edit|Write|MultiEdit|Bash` eşleyicili `mdk-koruma.mjs` kancası var, `ExitPlanMode` eşleyicisi Pre'de ve Post'ta yok, aynı yöneticide Epic 7 açılışında ise `ExitPlanMode` kancaları durur; Verilen `epic/genel/oturum.json`'da kayıtlı kimlik ve kapanmış terminal, olunca `ac({ epic: 'genel', devam: true, kip: 'normal', istem: 'X' })`, beklenen argümanlar `--resume <kayıtlı>` içerir ve `X` geçmez, kayıt yokken aynı çağrı yeni `--session-id` ve `X` ile başlar; Verilen açık Epic 7 ve genel terminalleri, olunca `yaz('genel', 'a')` ve `durdur('genel')`, beklenen yalnız genel süreç yazı alır ve öldürülür, `acikMi(7)` true kalır
  - Ne: `uygulama/terminal.mjs:41-119`: `const GENEL = 'genel'` ve dışa açık `GENEL_ANAHTAR`. `kancaAyarYaz(epic)` anahtar `genel` ise PreToolUse'a yalnız koruma kancasını yazar, PostToolUse boş dizi (ExitPlanMode Pre/Post yok); diğer anahtarlarda bugünkü içerik aynen. `ac`'ta `kayitli && istem && kip !== 'plan'` dalı `genel` için istemi eklemez (devamda açılış istemi yinelenmez). Oturum dosyası yolu değişmez (`epic/genel/oturum.json`, gitignore'da). `ana.mjs` ve `preload.cjs`'e dokunulmaz. Kapı testi mevcut terminal testindeki sahte pty kalıbını kullanır; gerçek claude çağrılmaz.
  - Kapı: `node test/uygulama-genel-oturum.test.mjs` (Kabul senaryolarının hepsi denetlenir)

- [ ] 390. Pano'dan açılan Proje sohbeti ekranı genel terminali bağlar, sürdürür ve sıfırlar
  - Kabul: Verilen Pano çizimi, olunca `panoHtml(veri)` üretilir, beklenen `data-sohbet-ac` öznitelikli "Proje sohbeti" düğmesi var; Verilen sahte DOM'lu `ekraniKur` ve Pano, olunca `[data-sohbet-ac]` tıklanır, beklenen orta bölme HTML'inde `id="terminal-kap"` ve `data-anahtar="genel"` var ve sağ bölmede `data-sohbet="ac"` ("Oturumu aç") ile `data-sohbet="yeni"` ("Yeni sohbet") düğmeleri var; Verilen sohbet ekranı, olunca "Oturumu aç" tıklanır, beklenen `mdk.terminal.ac` bir kez `{ epic: 'genel', devam: true, kip: 'normal' }` ve `node mdk-epic.mjs durum` içeren istemle çağrılır; Verilen açık genel oturum, olunca "Yeni sohbet" tıklanır, beklenen önce `mdk.terminal.durdur({ epic: 'genel' })` sonra `ac` `devam: false` ile çağrılır, Pano'ya dönüp yeniden "Proje sohbeti" açılınca `ac` yeniden çağrılmaz
  - Ne: `uygulama/ekran/sohbet.mjs` (yeni, ~40 satır, DOM'a dokunmaz): `SOHBET_ANAHTAR = 'genel'`, `sohbetIstemi()` (Türkçe açılış: "MDK projesinin genel sohbetisin; tüm Epic'leri ve projeyi konuşuruz. Önce `node mdk-epic.mjs durum` çalıştır ve kısaca özetle. PLAN.md ve Epic akışı komutları koruma altında; story yazma/onay uygulamadan yapılır."), `sohbetOrtaHtml()` (`<h1>Proje sohbeti</h1><div id="terminal-kap" class="terminal-kap" data-anahtar="genel"></div>`), `sohbetSagHtml()` (iki `wa-button`: `data-sohbet="ac"` "Oturumu aç", `data-sohbet="yeni"` "Yeni sohbet"). `uygulama/ekran/pano.mjs:126-141` `panoHtml` başlığın altına, `<form>` dışında `<wa-button type="button" data-sohbet-ac>Proje sohbeti</wa-button>` (menüye dokunulmaz: menü testleri beş düğme sayar). `uygulama/ekran/ekran.mjs`: `sohbetGoster()` (`ekranGoster` kalıbı, ~352-395 yanına): `gorunum = { tur: 'sohbet' }`, `sohbetKapat()`, `solYaz(d, null, 'pano')`, orta/sağ yazılır, `mdk.terminal` varsa `sohbetBirak = terminalBagla({ kap, mdk, epic: SOHBET_ANAHTAR })`; `gorunumYenile` (~452) `sohbet` türünde sohbeti yeniden çizmez (terminal bağı korunur); orta tıklama dinleyicisi (~619) `[data-sohbet-ac]` → `sohbetGoster()`; sağ tıklama dinleyicisi (~510) `data-sohbet="ac"` → `terminal.ac({ epic: SOHBET_ANAHTAR, istem: sohbetIstemi(), devam: true, kip: 'normal', cols: 100, rows: 30 })`, `"yeni"` → önce `terminal.durdur`, sonra aynı `ac` `devam: false`; hata sağ bölmede metin olarak yazılır. Kapı testi, mevcut ekran testlerindeki sahte DOM/mdk kalıbını kullanır ve `mdk.terminal` çağrılarını kaydeder (sahte DOM'da xterm kurulmaz; bağ `data-anahtar` ile denetlenir).
  - Kapı: `node test/uygulama-sohbet-ekran.test.mjs` (Kabul senaryolarının hepsi denetlenir)

## Hazır çözüm
- Yeniden kullanılanlar: `terminalYoneticisi` (`uygulama/terminal.mjs`), IPC (`uygulama/ana.mjs:105-116`, değişmez), `terminalBagla` (`uygulama/ekran/terminal-ekran.mjs`, değişmez), `mdk-koruma.mjs` (değişmez), `ekranGoster`/`sohbetKapat` kalıbı (`uygulama/ekran/ekran.mjs`).
- 389 çekirdeği:
  ```js
  const genel = anahtar(epic) === GENEL;
  const koruma = { matcher: 'Edit|Write|MultiEdit|Bash', hooks: [{ type: 'command', command: `node "${join(mdkKok, 'mdk-koruma.mjs')}"` }] };
  hooks: genel
    ? { PreToolUse: [koruma], PostToolUse: [] }
    : { PreToolUse: [{ matcher: 'ExitPlanMode', … }, koruma], PostToolUse: [{ matcher: 'ExitPlanMode', … }] }
  // ac():
  if (kayitli && istem && kip !== 'plan' && !genel) args.push(istem);
  ```
- 390 sağ düğmeler:
  ```js
  const acGenel = (devam) => mdk.terminal.ac({ epic: SOHBET_ANAHTAR, istem: sohbetIstemi(), devam, kip: 'normal', cols: 100, rows: 30 });
  if (h.dataset.sohbet === 'ac') acGenel(true);
  if (h.dataset.sohbet === 'yeni') mdk.terminal.durdur({ epic: SOHBET_ANAHTAR }).then(() => acGenel(false));
  ```
- 389 ve 390 farklı dosyalara dokunur → paralel koşabilir (`node mdk-paralel.mjs 389 390`). 390'ın kapısı sahte köprüyle sınar; uçtan uca doğrulama (Epic sonunda, gerçek uygulamada): uygulamayı aç, Pano → Proje sohbeti → Oturumu aç, `mdk-epic durum` özetini gör, uygulamayı kapat-aç, "Oturumu aç" önceki konuşmayı sürdürsün; PLAN.md düzenleme isteği koruma ile reddedilsin (ekran görüntüsü).

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 1, düğme/karar 3, terim 0, durum 0 (adlar: Proje sohbeti ekranı; Proje sohbeti, Oturumu aç, Yeni sohbet düğmeleri)
- Kod: dosya 4, satır ~150, yeni dosya 1, yeni bağımlılık 0
- Sadeleştirme: yeni IPC, sunucu ucu, oturum dosyası biçimi ya da gitignore satırı yok; mevcut Epic terminal yolu (`terminalYoneticisi`, `terminalBagla`, koruma kancası) `genel` anahtarıyla aynen kullanılır. Dışarıda bırakılanlar: harici Terminal.app, sohbet geçmişi listesi, birden çok genel sohbet, menüye ayrı giriş.
