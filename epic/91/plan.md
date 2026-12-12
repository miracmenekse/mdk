# Epic 91 — Epic iptal penceresi kapanmıyor; tamamlanmış Epic'te iptal düğmesi yok

## Bağlam
360 ile gelen iptal onay penceresi gerçek uygulamada "Vazgeç"le kapanmıyor. `uygulama/ekran/ekran.mjs` onay ve vazgeç dallarında `hedef.closest('wa-dialog')?.close?.()` çağırıyor; Web Awesome `wa-dialog`'da `close()` ve `hide()` yok (gerçek uygulamada `typeof` ile doğrulandı), `open = false` pencereyi kapatıyor. Pencere her açılışta `insertAdjacentHTML` ile ekleniyor ve kapanınca silinmiyor. 360'ın kapısı sahte DOM kullandığından hata görünmedi; bu yüzden kapı gerçek Electron penceresinde koşar.

## Senaryolar
1. İptal penceresi açık, kullanıcı "Vazgeç"e basıyor. Beklenen: pencere kapanır ve DOM'dan kalkar; API çağrılmaz.
2. Pencere açık, kullanıcı "İptal et"e basıyor. Beklenen: pencere hemen kapanır, iptal sürer.
4. Tamamlanmış bir Epic'in ekranı açılıyor. Beklenen: "Epic'i iptal et" düğmesi görünmez (kullanıcı kararı); analiz, tasarım ve geliştirmedeki Epic'lerde görünür.
3. Pencere iki kez açılıp kapatılıyor. Beklenen: sayfada aynı anda en çok bir iptal penceresi vardır.

## Story'ler

- [ ] 366. İptal penceresi Vazgeç ve İptal et ile kapanır, tek pencere kalır; tamamlanmış Epic'te iptal düğmesi yok
  - Kabul: Verilen gerçek uygulama penceresinde (Electron) bir Epic'in iptal penceresi açık, olunca "Vazgeç"e basılır, beklenen bir saniye içinde sayfada açık `wa-dialog.epic-iptal-pencere` kalmaz ve Epic iptal edilmemiştir; Verilen iptal penceresi iki kez açılıp her seferinde Vazgeç'le kapatılmış, olunca pencere üçüncü kez açılır, beklenen sayfada tek `wa-dialog.epic-iptal-pencere` vardır; Verilen iptal penceresi açık, olunca "İptal et"e basılır, beklenen pencere bir saniye içinde kapanır ve Epic'in durumu iptal olur; Verilen durumu `tamamlandi` olan bir Epic, olunca `epicKararHtml` çizilir, beklenen çıktıda `data-epic-iptal` düğmesi yoktur; Verilen durumu `analiz`, `tasarim` ya da `gelistirme` olan bir Epic, olunca `epicKararHtml` çizilir, beklenen `data-epic-iptal` düğmesi vardır
  - Ne: `uygulama/ekran/epic.mjs:178-185`: `iptalDugme` yalnız durum `tamamlandi` değilse çizilir.
    `uygulama/ekran/ekran.mjs:432-485`:
    - Onay ve vazgeç dallarında `close?.()` yerine pencere `open = false` ile kapatılır ve DOM'dan kaldırılır (`remove()`).
    - `iptalPenceresiAc` yeni pencere eklemeden önce sağ bölmedeki eski `wa-dialog.epic-iptal-pencere`'yi kaldırır.
    - Pencerenin kendi kapatma (×) düğmesiyle kapanması da `wa-after-hide` olayında pencereyi kaldırır ve `bekleyenIptal`'i boşaltır.
  - Kapı: `node test/epic-iptal-pencere-e2e.test.mjs` — `test/yardim` içindeki `electronAc` ile geçici bir depo kopyasında gerçek pencere açılır (kalıp `test/uygulama-epic-wa-e2e` testindeki gibi); Kabul senaryolarının hepsi denetlenir.

## Hazır çözüm
`const kapat = (d) => { if (!d) return; d.open = false; d.remove(); };` onay ve vazgeç dallarında `kapat(hedef.closest('wa-dialog'))`; `iptalPenceresiAc` başında `sag.querySelectorAll('wa-dialog.epic-iptal-pencere').forEach((d) => d.remove())`.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~15 satır, +0 dosya
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 2 (`uygulama/ekran/ekran.mjs`, `uygulama/ekran/epic.mjs`), satır ~17, yeni dosya 0 (kapı hariç), yeni bağımlılık 0
- Sadeleştirme: iki kapatma yeri tek yardımcıya iner.
