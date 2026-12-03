# Orca adaptörü (strateji sırası 2)

## Amaç
Koşu düzeni, worktree, paralel işçi ve canlı izleme Orca'ya bırakılır. MDK'nın elinde senaryo kapısı, kapının koşması, kurcalama koruması, model politikası ve story başına ölçüm kalır. Bağlantı tek dosyada durur: `mdk-orca.mjs`. Orca bir gün değişirse yalnız o dosya değişir.

## Kanıt (2026-12-03, `strateji/deneme-formu.md` "Sonuç")
- Arayüzsüz çalışır: `orca serve`.
- opencode'un model seçimi yalnız var olan worktree'de kabul edilir. Doğru sıra: `repo add` → `worktree create --setup skip --no-parent` → `worker-start --worktree path:<yol> --model <id>`.
- `worker_done` mesajı `orca orchestration check --run <id>` ile okunur. Mesaj `payload.outcome` ve `filesModified` taşır.

## Hazır çözüm
- Aranan: paralel ajan, worktree yönetimi, koordinatör/işçi, canlı izleme.
- Bulunanlar: Orca (MIT), vibe-kanban (panosu emekli), dyad (worktree yalıtımı), MDK'nın kendi `mdk-paralel` ve `mdk-dagit`'i.
- Seçilen: Orca. Gerekçe: kullanıcı kararı; arayüzsüz çalışıyor; model seçimi ve işçi bitti mesajı doğrulandı.
- `mdk-paralel` ve `mdk-dagit`, Orca yolu gerçek story'lerde kendini kanıtlayınca emekliye ayrılacak. O ayrı bir story.
