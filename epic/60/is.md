# Maliyet defteri

## Amaç
Sistemdeki bütün maliyet tek yerden izlenir: hangi Epic/story ne kadar tuttu, hangi yürütücü ve model ne harcadı, aboneliklerin kotasının ne kadarı gitti, biten story başına ortalama maliyet ne. Tek komut: `node mdk-maliyet.mjs [--epic N] [--ay YYYY-AA] [--json]`. Niyet ekranı bu veriyi `--json` ile okuyacak. Panel donduruldu: panele özellik eklenmez.

## Kanıt (2026-12-05, koddan doğrulandı)
- `metrikler.jsonl`: opencode 107 kayıt (77'sinde token, ~44,8M, 0,56 $) · agy 42 (27'sinde token, ~10,2M) · kodcu 8 + claude 15 (token yok) · antigravity 2 · orca 0.
- Zaman damgası karışık: `mdk-adim.mjs` saniye, `mdk-kayit.mjs` milisaniye yazıyor.
- `mdk-kayit.mjs` `maliyet`'i hep 0 yazar; `mdk-rol.mjs` `claude -p`'yi `--output-format json`'suz koşar, token ve oturum kimliği kaybolur.
- Orca token tutmaz (CLI'da usage yok, kendi veritabanında token sütunu yok). İşçinin token'ı opencode'un `~/.local/share/opencode/opencode.db` `session` tablosunda; `directory` Orca worktree yoluyla birebir eşleşir. Node 26 `node:sqlite` yerleşik, `panel/telemetri.mjs` bu veritabanını zaten okuyor.
- Claude oturum satırları (`~/.claude/projects/<proje>/*.jsonl`, alt ajanlar `<oturum>/subagents/`): `message.usage`, `message.model`, `message.id`, `timestamp`, `sessionId`, `isSidechain`, `agentId`. `panel/claude.mjs` yalnız toplam döndürür.
- agy yerel loglarında token yok (protobuf); tek kaynak koşturucunun okuduğu `result.usage`.
- Abonelik ücretleri ve yenilenme günleri sistemde yok. Bilinen: Claude Pro 20 USD/ay; OpenCode Go yenilenmesi ayın ~7'si.

## Hazır çözüm
- Aranan: Claude Code kullanım raporu, abonelik/kota izleme, Orca işçi kullanımı.
- Bulunanlar:
  - **ccusage** (kurulu değil): aynı Claude oturum dosyalarından gün/oturum/5 saatlik blok raporu. Story/Epic bağı yok, npm bağımlılığı.
  - **Claude Code OpenTelemetry** (ayarlı değil): collector ister, yalnız ileriye dönük veri.
  - **Orca kullanım ekranı**: Orca token tutmuyor (doğrulandı).
  - **opencode stats / export**: var, ama worktree ve zaman süzgeci yok.
  - **`claude -p --output-format json`**: usage, total_cost_usd, session_id'yi bağımlılıksız verir.
- Neden yetmedi: hiçbiri harcamayı story/Epic'e ve aboneliğe bağlamıyor. Seçim: sayılar araçların kendi verisinden okunur (Claude JSON çıktısı ve oturum dosyaları, opencode.db, agy `result.usage`); MDK yalnız bağlamayı yazar. ccusage yalnız gerekirse elle çapraz kontrol için.

## Kapsam
1. Her yürütücü kaydına token: kodcu `claude -p` JSON çıktısından, Orca işçisi opencode.db'den (worktree yolu), agy var olan alandan.
2. Planlayıcı ve oturum içi kodcu: Claude oturum satırları story zaman pencerelerine (git commit'leri) bağlanır, "yaklaşık" diye işaretlenir; kodcu oturumları çift sayılmaz; pencere dışı → "bilinmeyen".
3. `fiyat.json`'a abonelikler (aylık ücret, para birimi, yenilenme günü, kota birimi, kota, kaynak). Story maliyeti: kotanın %'si (kota biliniyorsa), abonelik payı (ücret × story token'ı / dönemdeki tüm token), API fiyatlı modelde token × fiyat. Bilinmeyen ücret uydurulmaz: "ücret girilmedi" / "tahmin".
4. Rapor komutu: gün, Epic, story, yürütücü/model toplamı, biten story başına ortalama, bilinmeyen satırı, `--json`.

## Kapsam dışı
- Panele görünüm. Copilot ve agy yerel veritabanları. Panelden yönetilen Epic oturumu (ayrı Epic).

## Kullanıcı yorumu (2026-12-05 16:11)
"uygundur. UI UX etkisini ver." → Yanıt: panel değişmez (donduruldu); görünen etki terminaldeki yeni `mdk-maliyet.mjs` raporu. Kroki: `etki/maliyet-defteri.html`. Yorum onay sayılmadı.
