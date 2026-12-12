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
