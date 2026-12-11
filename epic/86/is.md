# Makineler arası taşıma: git dışındaki Epic ve ölçüm dosyaları

## Sorun
MDK birden fazla bilgisayardan kullanılıyor (iş PC'si, Mac); iş GitHub üzerinden eşitleniyor. Ama `.gitignore`'daki bazı dosyalar uygulamada kullanıldığı halde diğer makineye geçmiyor:
- `epic/<no>/plan-taslak.md`: onaylanmamış plan/analiz taslağı (Epic 78'in yalnız taslağı var; diğer makinede analiz baştan yapılır).
- `metrikler.jsonl`: Modeller sekmesi, maliyet, kota, güven göstergeleri.
- `hakem.jsonl`: panel hakem sonuçları.
- `persona-tur/`: story persona tartışmaları (daha önce Mac'te görünmediği görüldü).
- `epic/<no>/oturum.json`: Epic'e bağlı Claude oturum kimliği ("Devam et"); oturumlar makineye özel `~/.claude` altında.
- `durum.json`, `.mdk-log/` (≈20 MB), `kararmodel.jsonl`, `etki/kararlar.jsonl`: anlık durum ve ham günlük.

## Bugünkü davranış
Bu dosyalar git dışında; diğer makinede panel ölçümleri boş başlar, taslak ve persona turları görünmez, "Devam et" yerine yeni oturum açılır.

## Ön öneri (karar değil)
`plan-taslak.md`, `persona-tur/`, `metrikler.jsonl`, `hakem.jsonl` git'e alınsın; `.jsonl` için `.gitattributes` `merge=union` ile iki makinenin eklediği satırlar otomatik birleşsin. `oturum.json`, `durum.json`, `.mdk-log/` dışarıda kalsın.

## Karara kalan sorular
- Kazanç gerçekten maliyete değer mi? Hangi dosyanın eksikliği gerçek iş kaybına yol açıyor (taslak) ve hangisi yalnız görsel eksiklik (ölçümler)?
- İki makine aynı anda çalışırsa jsonl çakışması / yinelenen satır riski ne; `merge=union` yeterli mi?
- Ölçümler commit gürültüsü yaratır mı (her adım sonrası değişen dosya), bunlar ayrı mı commit edilmeli?
- `oturum.json` diğer makinede ne yapmalı: yok sayılsın mı, "Devam et" yerine taslaktan yeni oturum mu başlasın?
- Kişisel/şirket verisi içeriyor mu (persona turları, günlükler)? Depo kişisel GitHub'da.
- Alternatif: git yerine ayrı bir eşitleme (ör. `mdk-esitle` ile dışa/içe aktarma) daha mı uygun?

## Notlar (2026-12-11, Epic açıldıktan sonra)
- **Asıl dosyaları git'e almak bugünkü koşturucuyu bozar:** `mdk-ortak.mjs` `temizGeriAl()` (≈satır 388) başarısız denemede `git reset --hard <hedef>` + `git clean -e .mdk-log -e durum.json -e metrikler.jsonl -e hakem.jsonl` yapıyor; yalıtım kopyalama döngüsü de (≈satır 327-350) `.mdk-log`, `durum.json`, `metrikler.jsonl`'u özellikle atlıyor. Bu dosyalar izlenirse her başarısız denemede son commit'e geri sarılır, aradaki ölçümler kaybolur. Çözüm bu korumayı izlenen dosyalara uyarlamalı (ör. reset öncesi yedekle/geri koy) ya da veriyi git dışı bir yolla eşitlemeli.
- **Geçici çözüm uygulandı (commit f23a51b):** Windows PC'deki kayıt/ölçüm dosyalarının anlık kopyası `kayit/windows-pc/` altına alındı ve push edildi: `metrikler.jsonl`, `hakem.jsonl`, `kararmodel.jsonl`, `durum.json`, `etki/kararlar.jsonl`, `persona-tur/`, `.mdk-log/`, Epic 76–79 `plan-taslak.md`. Diğer makinede `cp -rn kayit/windows-pc/. .` ile yerine konur (var olanı ezmez). Kök `.gitignore` kuralları bu klasörü de kapsadığından tazelemek için `git add -f kayit` gerekir.
- **Kullanıcı kararı:** Kayıt ve ölçümler MDK geliştirmesine özel bilgi; GitHub'da tutulmaları isteniyor. Açık soru artık "taşınsın mı" değil, "nasıl taşınsın".
- **Push öncesi tarama:** Anahtar/token/şifre bulunmadı; şirket verisi araması yalnız "dbeaver-mm" proje adının geçtiği bir kod satırını buldu.
- **Kopyanın sınırları:** Anlık kopya, otomatik tazelenmez. `.mdk-log` (≈20 MB ham günlük) her tazelemede depoyu büyütür: tutulsun mu, budansın mı, sıkıştırılsın mı kararı gerekiyor. `oturum.json` bilerek kopyalanmadı (Claude oturumları makineye özel).
