# Pano'dan Claude oturumu (uygulama içinde, Orca "Claude Chat" gibi)

## İstek (kullanıcı, 2026-12-05)
Uygulamanın Pano'sundan iş girilince yeni bir Claude oturumu açılsın. Oturum Claude masaüstü uygulamasında değil, **bizim uygulamamızın içinde** açılır: Orca'daki "Claude Chat" sekmesi gibi bir sohbet ekranında Claude Code'un yetenekleri (plan modu, sorular, izinler) kullanılır.

## Kullanıcı kararları (2026-12-05)
- Orca'nın yöntemi izlenir: Claude Code motoru arka planda çalışır, sohbet ekranını uygulama çizer.
- Claude Agent SDK yalnız `uygulama/` içinde bağımlılık olur (Electron istisnası). Çekirdek MDK bağımlılıksız kalır.
- Önce story 250 (istek kutusu), sonra bu Epic. 250 bitti (310e275).
- İlk deneme `claude://code/new` (Claude masaüstünde açmak) kullanıcı isteğine uymadı, iptal edildi.

## Kanıt (koddan / makineden)
- Orca (`/Applications/Orca.app`, `app.asar.unpacked/out`): `claude-stream-json-connection-*.js` claude CLI'yi `--input-format stream-json --output-format stream-json` ile uzun yaşayan süreç olarak açar. `agent-permission-args.js`'te `--permission-prompt-tool` ve `--include-partial-messages`, `structured-agent-session-host-assembly-*.js`'te `control_request` / `can_use_tool` yanıtı, `native-chat-ask-*.js`'te AskUserQuestion kartı var. Pakette `@anthropic-ai/claude-agent-sdk` de bulunur.
- `@anthropic-ai/claude-agent-sdk` 0.3.337: `query({ prompt: AsyncIterable<SDKUserMessage>, options })`. Seçenekler: `cwd`, `permissionMode` (`plan`, `acceptEdits`, `default`…), `canUseTool(toolName, input, { signal, suggestions })` → `{ behavior:'allow', updatedInput? } | { behavior:'deny', message }`, `resume`, `includePartialMessages`, `pathToClaudeCodeExecutable`. `Query` üzerinde `interrupt()` ve `setPermissionMode()` var. Platforma özgü Claude Code ikilisi isteğe bağlı bağımlılık olarak gelir (darwin/win32 x64+arm64). Yerel `claude` girişini (Pro aboneliği) kullanır.
- Var olan yol: `uygulama/ekran/pano.mjs istekGonder` → `/api/yapilacak` → `/api/yapilacak-epic` → Epic no. `uygulama/ana.mjs` + `preload.cjs` `window.mdk` köprüsü. `uygulama/ekran/ekran.mjs` orta bölmeyi yönetir.
- Tasarım: Figma `ov6dUo0vLvaZXGgBout9L2` node 103:30 ("MDK Masaüstü · Epic oturumu"; orta bölmede planlayıcı sohbeti, yazma kutusu, mod seçici).

## Hazır çözüm
- Aranan: ajan sohbetini uygulamaya gömmek, Claude Code'un plan modu / soru / izin yeteneklerini kullanmak.
- Bulunanlar:
  - **Claude Agent SDK** (seçilen): resmî, akışlı giriş, izin geri çağrısı, oturum devamı. Claude Code ikilisi pakette gelir.
  - **Ham `claude -p` stream-json**: Orca'nın yolu. Bağımlılık yok, ama denetim protokolü (`control_request`) belgesiz ve kırılgan.
  - **Gömülü terminal (xterm + node-pty)**: Claude'un terminal arayüzü görünür, sohbet kartları olmaz. Kullanıcı istemedi.
  - **`claude://code/new` (Claude masaüstü)**: kullanıcı istemedi.
  - **ACP**: Zed/Orca ekosistemi. İleride ayrı Epic.
- Neden kendimiz: motor ve protokol hazır alınır. Yalnız sohbet ekranı Figma tasarımına göre yazılır, çünkü MDK'nın Epic, plan ve onay kavramları başka arayüzde yok.

## Kapsam
1. Oturum yöneticisi (`uygulama/oturum.mjs`)
2. Ana süreç köprüsü (IPC)
3. Sohbet ekranı (mesajlar, araç satırları, izin, soru, plan kartları, yazma kutusu, mod seçici)
4. Pano'dan iş → Epic → sohbette plan modunda oturum; Epic'te "Oturumu aç / Devam et"

## Kapsam dışı
Tek onay eşlemesi (plan onayının story Kabul onayına dönüşmesi), Antigravity planlayıcısı, oturum çatallama ve geri sarma, model seçici (ilk sürümde varsayılan model), Windows'ta gerçek deneme.
