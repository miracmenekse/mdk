# Epic iptal penceresi kapanmıyor

Epic 79'un 360. story'siyle gelen "Epic'i iptal et" onay penceresinde "Vazgeç" pencereyi kapatmıyor; "İptal et" de iptal sürerken pencereyi açık bırakıyor. Gerçek uygulamada doğrulandı: `uygulama/ekran/ekran.mjs` `hedef.closest('wa-dialog')?.close?.()` çağırıyor ama Web Awesome `wa-dialog`'da `close()` (ve `hide()`) yok; kapatmanın yolu `open = false`. Kapı sahte DOM'la koştuğu için yakalanmadı. Ayrıca pencere her açılışta yeniden ekleniyor, kapanınca DOM'dan silinmiyor.
