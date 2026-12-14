# epic'i koştur dedim mac'te böyle bir sürü aynı şeyi açmaya çalıştı sonra…

epic'i koştur dedim mac'te böyle bir sürü aynı şeyi açmaya çalıştı sonra bazıları kapndı bunlar açık kaldı ve bu şekilde duruyorlar bunlar nedir?

Kaynak: yapılacaklar #39 (panelden).

## Ekler
- yapilacak-ek/39/Ekran_Resmi_2026-12-11_22.53.11.png

## Hazır çözüm
- 393: Ortamdaki `ELECTRON_RUN_AS_NODE=1` bilerek bırakılır. Gerçek `node` bu değişkeni yok sayar; mevcut `test/uygulama-kosu.test.mjs:204` ve `test/yardim.mjs` (`electronAc`, değişkeni zaten siliyor) değişmeden yeşil kalır. Böylece koşu ağacındaki `process.execPath` her yerde `node` olur; 12 Aralık'taki test yamaları gereksizleşir ama zararsızdır, kalır.
- 394 bittikten sonra planlayıcı `test/yardim.mjs` `electronAc`'e iki satırlık bağlantıyı `test:` commit'i olarak ekler: `spawn(ELECTRON, …)` çağrısına `detached: process.platform !== 'win32'`, hemen ardından `nobetciBaslat({ ebeveyn: process.pid, cocuk: c.pid })`; `kapat` ise `c.kill` yerine `agacOldur(c.pid, …)` kullanır. Bu bağlantıyı kod görevine vermiyoruz, çünkü koşturucu kod görevinde `test/*` yazmayı yasaklıyor. Bağlantıdan sonra tam `node test/hepsi.mjs` koşulur, e2e'ler yeşil olmalı.
- Doğrulama (elle, uygulamada): bir `uygulama/` story'si koştururken `ps -axo pid,command | grep Electron.app/Contents/MacOS/Electron` yalnız uygulamanın kendisini ve e2e penceresini göstermeli; `mdk-adim`/`mdk-isci`/`hepsi.mjs` satırları `node` ile başlamalı. Koşu "Durdur" ile kesilince Dock'ta yeni ikon kalmamalı.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 1 · kod ~90 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 1 (adlar: koşu çıktısında "node bulunamadı" uyarısı)
- Kod: dosya 3, satır ~90, yeni dosya 1 (`mdk-nobetci.mjs`), yeni bağımlılık 0; ayrıca planlayıcının `test/yardim.mjs` bağlantısı +4
- Sadeleştirme: `nodeBul` ve `yolGenislet` tek yerde (kopru.mjs) durur, kosu.mjs kopyalamaz; 393 ile 394 farklı dosyalara dokunur, paralel koşabilir.
