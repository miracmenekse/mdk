# Uygulamada gerçek Claude Code terminali

## İstek (kullanıcı, 2026-12-06)
"MDK'da Claude Chat'in arayüzünü kullanmak istiyordum, Orca'daki gibi." Epic 62'deki SDK sohbeti (uygulamanın kendi çizdiği kartlar) istenen şey değildi.

## Kullanıcı kararları (2026-12-06)
- Seçenek: **Claude Code'un kendisi (terminal)**. Epic ekranında gömülü terminalde gerçek `claude` çalışır, Claude'un kendi arayüzü birebir gelir (plan modu, sorular, onaylar, slash komutları). Orca benzeri yeniden çizilmiş sohbet ve VS Code eklentisi taklidi seçilmedi.
- Story 257-259 Kabul onaylı. Eski SDK sohbetinin kaldırılması (aday 260) sonraya kaldı; kod durur ama Epic ekranında kullanılmaz.

## Kanıt
- `node-pty` 1.1.0 macOS (arm64/x64) ve Windows (x64/arm64, conpty) için hazır derlenmiş (N-API) gelir. Electron 45'te derlemesiz çalıştı: `pty.spawn('claude', ['--version'])` → `2.1.337 (Claude Code)` (2026-12-06 deneme). Tuzak: npm yükleme betiklerini engellediği için `prebuilds/darwin-*/spawn-helper` çalıştırılabilir değildi (`posix_spawnp failed`); açılışta `chmod +x` gerekir.
- `claude --help` (2.1.337): `[prompt]` konumsal ilk istem, `--permission-mode plan`, `--session-id <uuid>` (kimlik baştan belirlenir), `--resume <id>`, `--settings <dosya-ya-da-json>` (kancalar dahil).
- Tek onay için Claude Code kancası: `PostToolUse` + `matcher: "ExitPlanMode"`; kanca girdisi stdin JSON'da `tool_input.plan`. Epic 63'teki `mdk-epic.mjs plan-onay <no> <plan-dosyası>` yeniden kullanılır.
- `@xterm/xterm` 6.0.0 + `@xterm/addon-fit`: VS Code terminalinin ekran kütüphanesi.

## Hazır çözüm
- Aranan: masaüstü uygulamasında gerçek terminal + Claude Code'un kendi arayüzü.
- Bulunanlar: **node-pty + xterm.js** (seçilen; VS Code, Hyper, Orca terminal sekmesi aynı ikiliyi kullanır); Claude Agent SDK ile kendi çizimimiz (Epic 62; kullanıcı istemedi); `claude://` ile Claude masaüstü (kullanıcı istemedi); ACP (ileride).
- Neden kendimiz: yalnız bağlama kodu yazılır (Epic başına süreç, yeniden bağlanma, kanca); terminal ve ekran hazır alınır.

## Kapsam
257 terminal yöneticisi (ana süreç), 258 terminal ekranı (Epic orta bölmesi), 259 tek onay kancası.

## Kapsam dışı
SDK sohbetinin kaldırılması (aday 260), Windows'ta gerçek deneme, birden fazla terminal sekmesi, model seçici (Claude'un `/model` komutu zaten var).
