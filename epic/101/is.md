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

## Hazır çözüm
- Aranan: assert mesajlarını sağlam ayrıştıran bir yardımcı. Bulunan: depoda yok; `mesajDizeleri` hatalı. Neden yetmedi: ayrıştırmaya gerek yok; kuralın amacı (her senaryonun mesajında adının geçmesi) düz metin aramayla sağlanıyor.
- Aranan: kapı denetimi için tek kaynak. Bulunan: `kapi-denetle.mjs` (yalnız plan düzeyi ve zayıf kapı uyarısı), `mdk-adim-kapi.mjs:125-148` (satır içi). Neden yetmedi: model aynı kontrolü çalıştıramıyor; ikisi tek işlevde birleşiyor.
- Aranan: skill dağıtımı. Bulunan: `mdk-esitle.mjs` Claude skill'lerini kuruyor; opencode 1.19.5 `skills/**/SKILL.md` biçimini okuyor. Neden yetmedi: skill'i yüklemek modelin kararına kalıyor; bu yüzden isteme ekleme asıl yol, skill kurulumu ek.
- Aranan: maliyet raporu. Bulunan: `mdk-maliyet.mjs` (ay ve Epic dökümü), `karsilastir.mjs` (model tablosu). Neden yetmedi: iyileştirme grubuna göre geçen kapı ve biten story başına toplam maliyet yok.

## Sadelik öngörüsü
Sadelik öngörüsü: düşük · kullanıcıya yeni 2 · kod ~230 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 2, durum 0
- Kod: dosya 7, satır ~230, yeni dosya 1, yeni bağımlılık 0

## Sadelik raporu
Sadelik raporu: öngörü düşük → gerçek kod düşük · dosya 7→5, satır ~230→165, yeni dosya 1→0, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 2, durum 0
- Büyüyen dosya: .mdk/olaylar.jsonl, mdk-adim.mjs
