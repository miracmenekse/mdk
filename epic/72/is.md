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
