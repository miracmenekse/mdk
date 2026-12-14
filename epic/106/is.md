# pano'dan mevcutta'ki tüm epicleri yönetebileceğim bir claude chat'i terminalde…

pano'dan mevcutta'ki tüm epicleri yönetebileceğim bir claude chat'i terminalde açıp, genel projeyle konuşabileiceğim bir chat istiyorum

Kaynak: yapılacaklar #43 (panelden).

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
Sadelik öngörüsü: orta · kullanıcıya yeni 4 · kod ~150 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 1, düğme/karar 3, terim 0, durum 0 (adlar: Proje sohbeti ekranı; Proje sohbeti, Oturumu aç, Yeni sohbet düğmeleri)
- Kod: dosya 4, satır ~150, yeni dosya 1, yeni bağımlılık 0
- Sadeleştirme: yeni IPC, sunucu ucu, oturum dosyası biçimi ya da gitignore satırı yok; mevcut Epic terminal yolu (`terminalYoneticisi`, `terminalBagla`, koruma kancası) `genel` anahtarıyla aynen kullanılır. Dışarıda bırakılanlar: harici Terminal.app, sohbet geçmişi listesi, birden çok genel sohbet, menüye ayrı giriş.

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 4→2, satır ~150→35, yeni dosya 1→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 1, düğme/karar 3, terim 0, durum 0 (adlar: Proje sohbeti ekranı; Proje sohbeti, Oturumu aç, Yeni sohbet düğmeleri)
- Büyüyen dosya: .mdk/olaylar.jsonl
