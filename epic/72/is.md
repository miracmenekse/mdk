# burada işlerin paralel gitmesini yapamıyoruz. bunu düzeltmek istiyorum. sistem paralel işlere izin verecek şekilde olmalı. buna göre kod yazmalı



Kaynak: yapılacaklar #20 (panelden).

## Hazır çözüm
- **Yeniden kullanılacak kod:**
  - `mdk-ortak.mjs` içinden: `kilitAl`/`kilitBirak` (birleştirme kilidi `mdk-dagit.mjs` ile aynı ad, `birlestir`), `agacOldur` (süreç ağacı öldürme), `adimBlogu`/`planSatiri` (PLAN ayrıştırma).
  - `mdk-paralel.mjs` içinden: worktree açma ve cherry-pick akışı, `MDK_PLAN_DOKUNMA` ve `MDK_METRIK` ortamı.
  - `mdk-adim.mjs` zaten `MDK_DURUM` ortamına saygı duyuyor, bu yüzden story başına durum dosyası için ona dokunmak gerekmiyor.
- **Geriye uyum:** `Ne:` yolu olmayan story tekildir. Bu yüzden `test/uygulama-kosu.test.mjs`'nin "aynı anda iki koşu olmaz" senaryosu (fixture'larda `Ne:` yok) değişmeden geçer. `durum().calisan` alanı da korunur. Planlayıcı kuralı zaten her story'ye `Ne: dosya:bas-bit` yazdırdığı için gerçek story'ler paralele uygundur.
- **Ana kopya güvenliği:** İşçinin ana kopyada yaptığı yazma işlemleri yalnız iki tane: `cherry-pick` ve `-- PLAN.md` yollu commit. İkisi de ancak dokunacakları dosyalar temizken yapılır. Diğer durumda iş dalda kalır ve çıkış 10 döner.
- **Bilinen riskler:**
  - (1) Aynı anda N worktree hızlı regresyon koşar. Sabit port kullanan testler (`test/uygulama-kopru.test.mjs` 4747) çakışıp yanlış kırmızı verebilir. Doğrulamada gözlenirse o test `HEPSI_HIZLI`'da atlanacak biçimde planlayıcı düzeltir.
  - (2) Mantıksal bağımlılık dosya çakışması olmadan da var olabilir (B, A'nın yeni fonksiyonunu kullanır). Bunun için `- Bağlı: N` kaçış yolu var.
  - (3) Ücretsiz kota paralelde daha çabuk biter. Tavan, model sayısıyla sınırlı.
- **Epic sonu (Claude):**
  - `CLAUDE.md` Süreç bölümünde "Paralel" maddesi güncellenir: uygulama bağımsız story'leri kendiliğinden paralel koşar, çıkış 9/10 eklenir, `node mdk-isci.mjs birlestir` yazılır.
  - `docs/gunluk.md`'ye ölçüm notu düşülür.
  - Canlı panel yeniden başlatılır.

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 3 · kod ~560 satır, +2 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 1, durum 2 (adlar: "birleştirmeye hazır" terimi/durumu, "N story koşuyor" durum satırı)
- Kod: dosya 6, satır ~560, yeni dosya 2, yeni bağımlılık 0
- Sadeleştirme: kullanıcıya ayar ya da yeni düğme yok; hangi story'lerin aynı anda koşacağı ve üst sınır otomatik hesaplanır; dosyası belli olmayan story eski sıralı yolda kalır; mdk-paralel CLI ve mdk-adim davranışı değişmez.

## Ek bulgu (Epic 68 oturumu, 2026-12-06)
- **Ana kopyada başarısız koşu başkalarının commit'lerini siliyor.** `mdk-adim.mjs` ve `mdk-rol.mjs` başarısız denemede `git reset --hard <başlangıç>` + `git clean -fdq` yapar. Koşu sürerken başka bir oturum commit atarsa o commit'ler de gider. 2026-12-06'da iki kez oldu: `mdk-adim 281` diğer oturumun 3 commit'ini (`yapılacak: ekle #20`, `epic 72: ac`, `yapılacak: epic #20`), `mdk-adim 283` Epic 68'in 2 commit'ini (281 ve rapor) sildi; ikisi de reflog'dan geri alındı.
- Story 288 worktree'de koşan story'leri korur, ama ana kopyada doğrudan çalıştırılan `mdk-adim`/`mdk-rol` hâlâ korumasız. Öneri: geri alma `reset --hard` yerine yalnız bu denemenin değiştirdiği dosyaları geri alsın, ya da başlangıçtan sonra HEAD ilerlediyse reset yerine durup uyarsın.
- (İkinci bulgu, worktree'de `node_modules` eksikliği, `8e41d9f` ile çözüldü.)

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 6→3, satır ~560→60, yeni dosya 2→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 1, durum 2 (adlar: "birleştirmeye hazır" terimi/durumu, "N story koşuyor" durum satırı)
