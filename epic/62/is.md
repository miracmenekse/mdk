# Pano'dan Claude oturumu

## İstek (kullanıcı, 2026-12-05)
Uygulamanın Pano'sundan iş girilince yeni bir Claude oturumu açılsın. Oturum bizim yazdığımız bir sohbet ekranında değil, Claude'un kendi arayüzünde açılsın (VS Code eklentisindeki gibi). Claude'un arayüzü yeni özellikler getiriyor (plan modu, soru pencereleri), planlamada işe yarar.

## Kullanıcı kararları (2026-12-05)
- Oturum Claude'un kendi arayüzünde açılır (Claude masaüstü uygulaması, Claude Code sekmesi).
- Önce story 250 (istek kutusu) biter, bu Epic onun üstüne kurulur.

## Kanıt (koddan / makineden)
- `/Applications/Claude.app` `claude://` adresini kaydeder (Info.plist `CFBundleURLSchemes`).
- Adres işleyicisi (`app.asar`): `claude://code/new?q=<istem>&folder=<klasör>`. Bu bağlantı Claude Code'da, verilen klasörde, istemi dolu yeni bir oturum açar (`q` ya da `prompt`; `folder`/`file` birden çok kez verilebilir; istem uzunluğu sınırlı). Finder'daki "New Claude Code Session Here" servisi de aynı bağlantıyı kullanır.
- Bağlantıda izin modu ya da model parametresi yok. Plan modunu kullanıcı arayüzden seçer.
- Masaüstü oturumları `~/.claude/projects` altına yazar, `panel/claude.mjs` harcama okuması değişmez.
- Var olan yol: `uygulama/ekran/pano.mjs istekGonder` → `/api/yapilacak` → `/api/yapilacak-epic` (`panel/sunucu.mjs:690`).

## Hazır çözüm
- Aranan: ajan oturumunu kendi arayüzümüzü yazmadan, Claude'un arayüzünde açmak.
- Bulunanlar:
  - **Claude masaüstü `claude://code/new` bağlantısı** (seçilen): hazır arayüz, plan modu ve soru pencereleri içinde; Mac ve Windows'ta aynı uygulama.
  - **VS Code Claude eklentisi**: bu makinede VS Code yok; eklenti yalnız VS Code içinde çalışır, Electron uygulamamıza gömülemez.
  - **Terminalde `claude --permission-mode plan`** (yedek): masaüstü uygulaması yoksa.
  - **`claude --remote-control`**: oturum claude.ai/masaüstünde görünür ama arkada bir terminal süreci açık kalmalı; ilk sürüm için gereksiz.
  - **Kendi sohbet ekranımız (`claude -p --output-format stream-json`)**: Claude'un yeni arayüz özelliklerini kaçırır; kullanıcı istemedi.
- Neden kendimiz: yalnız bağlantıyı üreten ve açan ince betik (`mdk-oturum.mjs`) ve tek API ucu yazılır; arayüz hazır alınır.

## Kapsam
1. `mdk-oturum.mjs`: istem + bağlantı üretir, platform açıcısıyla açar; masaüstü yoksa terminal yedeği; `.mdk-log/oturum.jsonl` kaydı.
2. `/api/oturum-ac` + Pano'da "Claude oturumu aç" onay kutusu + Epic ayrıntısında "Claude'da aç" düğmesi.

## Kapsam dışı
Oturum sonucunu uygulamaya geri okumak, tek onay eşlemesi, Windows'ta gerçek deneme (açık iş).
