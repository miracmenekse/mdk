# Başarısız denemede emek korunsun: süre dolunca değerlendir, en iyi noktadan devam et

Epic 79'da story 356'nın kapısı geçerliydi ama atıldı:
- deepseek kapıyı 353. sn'de yazdı (sözdizimi temiz, Senaryo 1-5 etiketli, kod yokken doğru nedenle kırmızı).
- Kırmızıyı kendi hatası sandı, 600. sn'ye kadar "düzeltmeye" çalıştı; 600. sn'de öldürüldü.
- Koşturucu `sure` nedeninde yazılan dosyaya hiç bakmadan sildi. Kapı her model için tek deneme alır, ipucu yok.

Kod denemelerinde de aynı israf var: başarısız her deneme `denemeyiGeriAl` ile sıfırlanır; 5 senaryodan 4'ünü geçiren deneme de silinir, sonraki deneme sıfırdan başlar. Süre dolunca kapı hiç koşulmaz.

Kullanıcı kararları (2026-12-12):
- Devam kuralı: **ilerleme varsa devam**. Ölçü: kapıdaki ilk başarısız senaryo numarası (kapı geçtiyse ∞). Kurcalama ya da ilerleme yoksa o deneme taşınmaz.
- Model geçişinde (eskale dahil) aynı kural: yeni model en iyi hâlden başlar.

İstenen:
1. Süre dolunca değerlendir (kapı ve kod): yazılan iş normal denetimlerden geçer; geçerse kabul.
2. Kapı istemine kural: test, adımın henüz yazılmamış davranışı yüzünden kırmızıysa bitir; yalnız test çöküyorsa düzelt.
3. Kapıya model başına deneme hakkı (DENEME) ve ipucu; geçersiz kapı dosyası silinmez, sonraki deneme onu düzeltir.
4. Kod: en iyi noktadan devam. Her başarısız denemeden sonra çalışma kopyası CP'ye döner ve o ana kadarki en iyi denemenin yaması uygulanır.
5. Her denemenin yaması ana kopyada `.mdk-log/deneme/` altında saklanır (worktree silinse de kalır).

Kaynak: Epic 79 story 356 kapı oturumu (opencode oturumu ses_d9672f5afffeDUm7tScS9z1Qsr), 2026-12-12.

## Hazır çözüm
- **Ne arandı:**
  - Depoda: kapı üretimi (`mdk-adim-kapi.mjs kapiUret`), süre sınırı (`mdk-ortak.mjs kos`), geri alma (`denemeyiGeriAl`, `sifirla`), kapı tanısı (`mdk-denetim.mjs yapilandirilmisTani`), senaryo kapsamı (`mdk-senaryo.mjs kapsamDenetle`), sahte modelli test kalıpları (`test/kapi-senaryo.test.mjs`, `test/kosturucu-motor.test.mjs`).
  - Dışarıda: ajan döngülerinde ara durumu saklama (checkpoint), yani en iyi ara durumdan sürdürme. Git yamasıyla saklama standart bir yol; ek kütüphane gerekmiyor.
- **Ne bulundu ve kullanılacak:** `kapiUret`'in enjekte edilebilir `calistir`'ı (test için), `kapsamDenetle`, `yapilandirilmisTani`, `denemeyiGeriAl`, `git diff --binary` ve `git apply --index`.
- **Neden yetmedi:**
  - `sure` nedeni dosyayı denetlemeden siliyor.
  - Kapıda deneme hakkı ve ipucu yok.
  - Kod denemesinde ilerleme ölçülmüyor; her deneme sıfırdan başlıyor.
  - Yamalar worktree ile birlikte kayboluyor.

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 0 · kod ~350 satır, +1 dosya, +0 bağımlılık
Sadelik öngörüsü: düşük · kullanıcıya yeni 0 · kod ~350 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (yalnız koşu günlüğünde "önceki işin üzerinden devam" satırı ve `.mdk-log/deneme/` yamaları)
- Kod: dosya 4 (`mdk-adim-kapi.mjs`, `mdk-senaryo.mjs`, `mdk-adim.mjs`, yeni `mdk-deneme.mjs`), satır ~350, yeni dosya 1, yeni bağımlılık 0
- Sadeleştirme: tek ölçü (başarısız vakanın kapıdaki sırası) ve tek kural (en iyiyi aşarsa taşı); yeni ayar ya da ortam değişkeni yok. Etiketi ve yorumu olmayan eski kapılarda ölçü yoktur ve bugünkü davranış (sıfırdan başla) sürer. Doğrulama: story kapıları, Epic sonunda tam `node test/hepsi.mjs`, ardından Epic 79'un kalan story'lerinin gerçek koşusu.

## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 4→3, satır ~350→119, yeni dosya 1→1, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 0, durum 0 (yalnız koşu günlüğünde "önceki işin üzerinden devam" satırı ve `.mdk-log/deneme/` yamaları)
- Büyüyen dosya: .mdk/olaylar.jsonl, mdk-adim.mjs
