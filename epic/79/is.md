# Epic ekranındaki karar alanları uçtan uca çalışsın; Epic iptal edilebilsin

Kullanıcı Epic ekranındaki karar kutusundan (Onayla, Reddet (not), Yorum, Figma'da çiz) girdiği kararların etkisini göremiyor:
- Red ve yorum yalnız `karar-bekle` izleyicisi açık bir Claude oturumuna metin olarak düşüyor. Ekranda ne olduğu görünmüyor, `epic/<no>/is.md`'ye yazılmıyor, oturum izlemiyorsa kayboluyor (Epic 77'deki yorum böyle kaçtı).
- Epic iptal etmenin yolu yok: durum makinesinde (`mdk-fsm.mjs`) story için `iptal` var, Epic için yok. Epic 78'deki "red ediyorum, bu epic'i sil" kararı uygulanamadı.

İstenen:
- Ekrandaki her karar alanı bir motor olayı üretsin, sonucu ekranda görünsün (karar geçmişi), notu `epic/<no>/is.md`'ye eklensin.
- Claude oturumu açıkken karar oturuma iletilsin; kapalıyken bekleyen karar olarak Epic ekranında dursun.
- "Epic'i iptal et": onay isteyerek Epic'i `iptal` durumuna alır, bekleyen story'leri iptal eder, Epic listede soluk/arşivde görünür.

Kaynak: Epic 77 yorumu (uygulamadan, 2026-12-11).

## Hazır çözüm
- **Ne arandı:**
  - Depoda: karar iletimi (`karar-bekle.mjs`, `panel/karar.mjs`), terminale yazma (`uygulama/terminal.mjs yaz/acikMi`), koşu durdurma (`uygulama/kosu.mjs durdur`), ölü worktree temizliği (`mdk-uzlas.mjs uzlastir`), tek commit'li olay yazımı (`mdk-motor.mjs yazVeUygula`), story `iptal` durumu (`mdk-fsm.mjs STORY_IZIN`), story bloğu okuma (`mdk-ortak.mjs adimBlogu`), arşivleyici (`mdk-arsiv.mjs`).
  - Dışarıda: Electron/node-pty'de çalışan bir oturuma mesaj enjekte etme kalıbı (pty `write` + `\r`). Bu standart bir yol; ek kütüphane gerekmiyor.
- **Ne bulundu ve kullanılacak:** `terminal.yaz`, `yazVeUygula` (`ekYollar` ile is.md ve iptal kaydı aynı commit'e girer), `uzlastir` + koşu kaydı (`dal`, `worktree`), `adimBlogu`, `kararEkle` (jsonl geriye uyum için kalır), `gecisDenetle` deseni.
- **Neden yetmedi:**
  - Karar için motor olayı ve geçmişi yok.
  - `kosu.durdur()` bütün koşuları öldürür; tek story durdurma yok.
  - `uzlastir` yalnız ölü koşunun worktree'sini siler; kodu saklamaz, dalı silmez.
  - Story'yi `iptal`'e götüren olay yok.
  - Arşivleyici adımsız ya da iptal Epic'i taşımaz.
  - `karar-bekle` iletilmiş kararı bilmez, bu yüzden aynı karar iki kez gelir.

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 3 · kod ~500 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 1, terim 1, durum 1 (adlar: "Epic'i iptal et" düğmesi + onay penceresi; terim "İptal"; Epic durumu `iptal`; Karar geçmişi satırlarında "İletildi"/"Bekliyor" rozeti ve listede "Karar bekliyor" rozeti mevcut karar kutusunun parçası)
- Kod: dosya 14, satır ~500, yeni dosya 1 (`mdk-iptal.mjs`), yeni bağımlılık 0
- Sadeleştirme: iptal mantığı tek işlevde (`epicIptal`), CLI ve sunucu onu çağırır; karar iletimi mevcut `terminal.yaz` + `yazVeUygula` ile, yeni kanal yok; olay günlüğü doğruluk kaynağı, `etki/kararlar.jsonl` yalnız geriye uyum için kalır ve tüm oturumlar uygulama terminaline geçince kaldırılabilir (ayrı iş). Doğrulama: her story kapısı, Epic sonunda tam `node test/hepsi.mjs`, gerçek uygulamada yorum iletimi ve deneme Epic iptali ekran görüntüsüyle.

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 14→4, satır ~500→95, yeni dosya 1→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 1, terim 1, durum 1 (adlar: "Epic'i iptal et" düğmesi + onay penceresi; terim "İptal"; Epic durumu `iptal`; Karar geçmişi satırlarında "İletildi"/"Bekliyor" rozeti ve listede "Karar bekliyor" rozeti mevcut karar kutusunun parçası)
- Büyüyen dosya: .mdk/olaylar.jsonl, uygulama/ekran/ekran.mjs
