# Alt yürütücü kapı verimi: yanlış senaryo reddi, öz-denetim, rehber ve maliyet ölçümü

Belirti: Story 361'den sonra (d0caeac, 2026-12-12) kapı üretimi %56'dan %24'e düştü. 46 denemenin 22'si `kapi_senaryo` ile reddedildi. 368, 369, 372, 378, 379, 380 ve 381'in kapıları çıkmıyor.

Kök neden (2026-12-13'te doğrulandı): `mdk-senaryo.mjs` içindeki `mesajDizeleri`, assert mesajını ilk "virgül + tırnak" noktasından okuyor. Önceki argümanda metin varsa doğru yazılmış `'Senaryo N: …'` mesajını göremiyor; örnek `assert.equal(kip, 'plan', 'Senaryo 1: …')`. Reddedilen 11 kapının metni opencode.db'den çıkarıldı, 9'unda mesajlar doğruydu. Sıra kontrolü de dosya başındaki senaryo listesi açıklamasını sırasızlık sayıyor (381). Ret ipucu da hangi kuralın bozulduğunu söylemiyor.

İkinci gözlem: 56 kapı oturumunda 363 okuma ve 583 kabuk komutu var. `test/yardim.mjs` 28 kez baştan okunmuş. Model projenin değişmeyen bilgisini her seferinde yeniden keşfediyor ve bir deneme 380–620 bin token harcıyor.

İstenen (kullanıcı kararı, 2026-12-13):
1. Senaryo kontrolü doğru mesajları görsün; ret ipucu kesin sorunu söylesin.
2. Model, koşturucunun kontrolünün aynısını bitirmeden önce kendisi çalıştırabilsin (öz-denetim komutu).
3. Kapı ve kod rehberleri `esit/` altında SKILL.md biçiminde tek kaynak olsun. Koşturucu bunları görev türüne göre isteme eklesin. `mdk-esitle` bunları opencode skill'i olarak da kursun.
4. Maliyet doğru ölçülsün. Her kayıtta hangi iyileştirmenin açık olduğu yazılsın. Rehber için aynı dönemde A/B karşılaştırması (story numarasının tek ya da çift oluşuna göre) yapılsın. Rapor, deneme başına değil **geçen kapı başına ve biten story başına toplam maliyeti** (başarısız denemeler dahil) göstersin.

Kaynak: Epic 98 oturumunda kullanıcıyla yapılan inceleme (2026-12-13).
