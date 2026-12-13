---
name: mdk-kapi
description: MDK kapı (kabul testi) yazma görevinde yükle. Kapı dosyasının biçimi, senaryo etiketleri, kırmızılık şartı ve test yardımcıları.
---

# MDK kapı yazma rehberi

Görevin: istemdeki story'nin `- Kapı:` satırındaki test dosyasını yazmak. Kodu yazmıyorsun; kod henüz yok, testin **kırmızı** olması beklenir.

## Koşturucu kapıyı şu sırayla denetler (hepsi geçmeli)
1. Yalnız istenen kapı dosyası yazıldı; başka dosyaya dokunulmadı.
2. `node --check <dosya>` temiz (sözdizimi).
3. Kabul satırındaki her senaryo (`;` ile ayrılmış, sırayla 1, 2, 3 …) kapıda etiketli; listede olmayan numara yok.
4. Etiket sırası ve mesaj kuralı (aşağıda).
5. Kapı komutu şimdiki kodda **başarısız** çıkıyor (kod yazılmadan geçen kapı reddedilir).

İstemde öz-denetim komutu varsa bitirmeden onu çalıştır; "temiz" demiyorsa söylediğini düzelt ve yeniden çalıştır.

## Senaryo etiketleri ve mesajlar
- Her senaryonun vakasının üstüne `// Senaryo N` yorumu koy. Vakaları 1, 2, 3 … sırasıyla yaz; numara geriye dönmez.
- Dosya başında senaryoları listeleyen açıklama yorumu yazabilirsin; denetim her numaranın yalnız ilk görünüşüne bakar, ama vakalar yine sıralı olmalı.
- Her etiketli N için en az bir assert/throw mesajı tırnak içinde `Senaryo N:` ile başlamalı:
  `assert.equal(r.kod, 0, 'Senaryo 2: geçerli girdide çıkış 0')`
- Mesajı şablonla üretme (`` `${ad}: …` ``); numarayı metne açıkça yaz.

## Kapı neyi sınamalı
- **Davranışı** sına: işlevi çağır ya da betiği koştur, çıktıyı/çıkış kodunu/yazılan dosyayı denetle. Kaynak dosyada metin aramak (`readFileSync('x.mjs').includes(...)`) zayıf kapıdır, reddedilebilir.
- Henüz olmayan dışa aktarımı içe aktarırken tüm dosya çökmesin istiyorsan `const { f } = await import('../x.mjs')` kullan; o zaman ilgili senaryo `typeof f === 'function'` ile açıkça kırmızı olur.
- Gerçek ağ, gerçek opencode, gerçek kullanıcı dizini kullanma. Geçici depo ve sahte betik kullan.
- Kapı her platformda `node …` ile koşar; `test -f` gibi kabuk komutları yerine `existsSync` kullan.

## Test yardımcıları (`test/yardim.mjs`, yeniden okumana gerek yok)
- `KOK`: depo kökü. `gecici(on)`: geçici dizin. `oku(yol)`: dosya ya da `''`.
- `depo({ 'yol': 'içerik', … })`: geçici git deposu (`.gitignore` hazır), yolunu döner. `commit(R, mesaj)`: hepsini commit eder, HEAD döner. `git(R, ...argümanlar)`: `spawnSync` sonucu.
- `kos(betik, argümanlar, { cwd, env, zaman })` → `{ kod, cikti, sn }`: betiği temiz ortamla eşzamanlı koşar (iç MDK değişkenleri sızmaz). `kosArka` aynısı, Promise döner.
- `stub(D, govde)`: sahte opencode `.mjs` yazar, yolunu döner; `MDK_OPENCODE` ile ver. Her çağrıda `D/istem-<n>.txt`, `D/modeller.log` kaydeder. Gövdede `M`, `n`, `ISTEM`, `yaz(f, i)`, `metin(t)`, `olay(o)`, `uyu(sn)` var.
- `metrikler(yol)`: jsonl satırlarını nesne dizisi olarak döner.
- `denetci(ad)`: `vaka`, `kontrol(kosul, mesaj)`, `bitir()`; çok vakalı testlerde ilk hatada durmadan hepsini raporlar.

## Bitirince
Testi bir kez koş. Yazılmamış davranış yüzünden kırmızıysa iş bitti: dur. Yalnız test kendi hatasıyla çöküyorsa (sözdizimi, yanlış import, kurulum) düzelt.
