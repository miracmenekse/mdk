# Epic iptal penceresi kapanmıyor

Epic 79'un 360. story'siyle gelen "Epic'i iptal et" onay penceresinde "Vazgeç" pencereyi kapatmıyor; "İptal et" de iptal sürerken pencereyi açık bırakıyor. Gerçek uygulamada doğrulandı: `uygulama/ekran/ekran.mjs` `hedef.closest('wa-dialog')?.close?.()` çağırıyor ama Web Awesome `wa-dialog`'da `close()` (ve `hide()`) yok; kapatmanın yolu `open = false`. Kapı sahte DOM'la koştuğu için yakalanmadı. Ayrıca pencere her açılışta yeniden ekleniyor, kapanınca DOM'dan silinmiyor.

## Hazır çözüm
`const kapat = (d) => { if (!d) return; d.open = false; d.remove(); };` onay ve vazgeç dallarında `kapat(hedef.closest('wa-dialog'))`; `iptalPenceresiAc` başında `sag.querySelectorAll('wa-dialog.epic-iptal-pencere').forEach((d) => d.remove())`.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~17 satır, +0 dosya, +0 bağımlılık
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~15 satır, +0 dosya
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 2 (`uygulama/ekran/ekran.mjs`, `uygulama/ekran/epic.mjs`), satır ~17, yeni dosya 0 (kapı hariç), yeni bağımlılık 0
- Sadeleştirme: iki kapatma yeri tek yardımcıya iner.

## Sadelik raporu
Sadelik raporu: öngörü düşük → gerçek kod düşük · dosya 2→2, satır ~17→25, yeni dosya 0→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 0, durum 0
- Büyüyen dosya: uygulama/ekran/ekran.mjs
