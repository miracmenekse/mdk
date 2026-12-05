# Masaüstü uygulaması: kabuk ve ekranlar

## Amaç
Panelin yerine Windows ve macOS'ta çalışan bir masaüstü uygulaması gelir. Tasarım Figma'da onaylandı (2026-12-05):
- Pano: `ov6dUo0vLvaZXGgBout9L2` node 103:108
- Epic oturumu: node 103:30
- Pencere çubukları: node 103:210

İşlevler panel kadardır. Bu Epic kabuğu, Pano'yu, Epic ekranını (okuma + karar), durum çubuğunu ve paketlemeyi yapar. Plan modunda planlayıcı sohbeti ve tek onay ayrı bir Epic olacak (sıradaki: "Epic oturumu").

## Kullanıcı kararları (2026-12-05)
- Kabuk **Electron**. "Yalnız Node yerleşikleri" kuralına istisna yalnız `uygulama/` klasöründe geçerlidir. Bu klasörün kendi `package.json`'u olur, çekirdek MDK bağımlılıksız kalır.
- Bugünkü panelin görsel dili kullanılmaz; Orca benzeri koyu düzen kullanılır.
- "Önce API": mantık betik ve API'de durur, ekran incedir. Panelin `ciz.mjs`'sine yeni özellik eklenmez.
- Tek onay (Epic oturumu Epic'inde uygulanacak).

## Kanıt (koddan)
- `panel/sunucu.mjs:25` `export async function baslat(dir, port)`: panel sunucusu içe aktarılarak başlatılabilir. 28 API ucu var (`/api/durum`, `/api/karar`, `/api/kabul-onay`, `/api/yapilacak`, `/api/yapilacak-epic`…) ve canlı akış (SSE).
- `mdk-maliyet.mjs --json`: maliyet verisi (Epic 60).
- Orca ve Claude masaüstü uygulamalarının ikisi de Electron (`/Applications/*.app/Contents/Frameworks/Electron Framework.framework`).
- Bu Mac'te npm ve Node 26 var. Windows PC'de denenmedi.

## Hazır çözüm
- Aranan: masaüstü kabuğu, paketleme, ajan sohbetini gömme.
- Bulunanlar:
  - **Electron** (seçilen): Node'u içinde taşır, bugünkü betikler ve sunucu yeniden yazılmadan çalışır; tek koddan `.dmg` ve `.exe`.
  - **Tauri**: küçük, ama Rust kabuk ve Node'u ayrı süreç olarak taşımak gerekir.
  - **Orca bölmesi**: eklenti altyapısı doğrulanamadı, tek şirkete bağlanma riski var.
  - **Yerel web'de kalmak**: terminalsiz kurulum açığını kapatmaz.
  - **Paketleme**: electron-builder (dmg + nsis) yaygın standart.
  - **Sohbet**: ilk sürümde `claude -p --output-format stream-json`, ileride ACP. Sohbet bu Epic'te yok.
- Neden kendimiz: kabuk hazır alınır (Electron). Ekran Figma tasarımına göre yazılır, çünkü Orca/Claude arayüzleri MDK'nın Epic, senaryo ve kapı kavramlarını bilmiyor.

## Kapsam
1. İskelet: `uygulama/` (package.json, Electron ana süreci). Panel sunucusunu boş bir yerel portta başlatır, pencereyi açar, kapanınca sunucuyu kapatır.
2. Pano ekranı: istek kutusu (şimdilik var olan yapılacak → Epic yolu), onay bekleyenler, çalışan koşular, bu ay maliyet, son olaylar.
3. Epic ekranı: solda proje ve Epic listesi; sağda Epic ayrıntısı (durum, story'ler, senaryolar, Kabul onayı, onay/yorum/red); ortada şimdilik Epic'in iş dosyası ve planı (sohbet sonraki Epic'te).
4. Durum çubuğu: abonelik payı/kota, Orca bağlı mı, git durumu; `/api/maliyet` (mdk-maliyet --json).
5. Paketleme: macOS `.dmg`, Windows `.exe` (imzasız ilk sürüm).

## Kapsam dışı
Planlayıcı sohbeti ve oturum devamı, tek onay eşlemesi (sıradaki Epic). Modeller, Depo, Araştırma ve Personalar ekranlarının yeni tasarımı (sonra; o zamana kadar gezinmeden eski panel görünümü açılır). Kod imzalama ve otomatik güncelleme.
