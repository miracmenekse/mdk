# Bağlam diyeti (strateji sırası 0)

## Amaç
Planlayıcı ve yürütücü daha az token harcasın. Kaynak: `strateji/katman-raporu.md`, acı noktaları c1 ve a4.

## Ölçüm (taban, 2026-12-03)
Kaynak: `.mdk-log/adim*.jsonl`, son 39 opencode koşusu.
- Story başına medyan değerler: 12 tur; ilk istemde ~10k token; toplamda ~326k token (her tur geçmişi yeniden gönderir).
- Yürütücü koşularının **%33'ü `PLAN.md`'yi okudu**, oysa `yurutucu-kurallar.md` "açma" diyor. Kural metni işe yaramıyor.
- `PLAN.md` 290 KB (~80-100k token). Bunun 267 KB'ı bitmiş Epic'lerden oluşuyor.
- Önceki "sabit 55-110k" yorumu yanlıştı. Sabit yük küçük; asıl yük tur sayısı ile o turlarda okunan büyük dosyalardan geliyor.

## Kapsam
1. Bitmiş Epic'ler `PLAN-gecmis.md`'ye taşınacak (`mdk-arsiv.mjs`). Hedef: `PLAN.md` < 20 KB.
2. Geçmişe ihtiyaç duyan okuyucular arşivi de okuyacak: `mdk-epic ac` (sıradaki no) ve panel (geçmiş Epic'ler). Panelin görünümü değişmeyecek (panel donduruldu).
3. Katman kontrolü kodda olacak: `mdk-epic gelistir`, `epic/<no>/is.md`'de dolu bir `## Hazır çözüm` bölümü yoksa reddedecek. Planlayıcı Claude da olsa Antigravity de olsa aynı kontrol çalışır.
4. Yürütücü token'ı story başına ölçülecek (`mdk-olc.mjs`). Kabul, bununla önce/sonra karşılaştırılarak doğrulanacak.

## Hazır çözüm
- Aranan: depo/plan arşivleme ve bağlam bütçesi.
- Bulunanlar: Aider repomap (Story 226'da zaten alındı), spec-kit (özellik başına ayrı spec klasörü), Orca (worktree ve koşu düzeni).
- Neden yetmedi: hiçbiri MDK'nın `PLAN.md` biçimini bilmiyor. Arşivleme 1 dosyalık bir iş. spec-kit'in "özellik başına dosya" fikri ileride Orca adaptörüyle birlikte yeniden değerlendirilecek.

## Sonuç (2026-12-03)
- Bitti: story 227-230, hepsi `mdk-rol kodcu` (Haiku) ile, ilk denemede.
- `PLAN.md` 290 KB'tan 29 KB'a indi (−%90). 44 Epic `PLAN-gecmis.md`'ye taşındı. Panelin verisi ve sırası önceki hâliyle birebir aynı (57 bölüm, 221 story).
- **Hedef tutmadı:** hedef < 20 KB'tı. Kalan 29 KB, Epic/Faz başlığı taşımayan eski bölümlerden geliyor (`## Panel`, karar notları).
- **Kabul henüz doğrulanmadı:** "sonra" ölçümü yok. Bu Epic'teki koşular kodcu ile yapıldığı için opencode kaydı oluşmadı; `mdk-olc.mjs` şimdilik yalnız opencode `adim*.jsonl` okuyor. Planlayıcı token'ı (c1) hiç ölçülmedi. Takip: `mdk-olc`'a kodcu/agy kayıt biçimini öğretmek.
- Plandan sapmalar:
  - Epic başına bölme yerine arşivleme yapıldı, çünkü daha az okuyucu etkileniyor.
  - Yürütücü istemi ayrıca küçültülmedi. Sorun istem değil, `PLAN.md`'nin okunmasıydı; arşiv bunu çözüyor.
  - Arşiv dosyasının adı ve panel sırası düzeltmesi Claude'un elle yaptığı küçük düzeltmeler.
