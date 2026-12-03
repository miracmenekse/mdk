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

## Sonuç (2026-12-04)
- Bitti: story 236-238, hepsi `mdk-rol kodcu` (Haiku) ile. `node mdk-orca.mjs kos <no>` çalışıyor; MCP'de `mdk_orca_kos` var.
- **Gerçek Orca ile uçtan uca doğrulandı** (geçici depoda): işçi 14 sn'de bitirdi, kapı worktree'de yeşil, değişiklik ana dala tek commit (`adım 1: … (orca/<model>)`), ölçüm `yurutucu: orca`.
- Sahte testlerin yakalamadığı iki gerçek davranış, Claude'un elle düzeltmesiyle adaptöre ve sahte Orca'ya eklendi:
  - Orca, orchestration komutunu gönderen terminali bilmek ister (`no_active_sender_terminal`). Adaptör depoda `mdk-koordinator` başlıklı bir Orca terminali açar (varsa onu kullanır) ve `worker-start --from`, `check --terminal` ile verir.
  - Model kotası dolunca işçi hata vermez, günlerce yeniden denemeyi bekler. Adaptör süre dolunca işçiyi `worker-stop` ile durdurur, çıkış 6.
- Worktree yerel HEAD'den açılıyor (push edilmemiş commit'ler dahil); dal `t/<ad>`.
- Açık: kota dolduğunu süreyi beklemeden anlamak (işçi terminalinin son satırlarında "usage limit"). `SURE` varsayılanı 1800 sn.
