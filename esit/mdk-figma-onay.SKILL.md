---
name: mdk-figma-onay
description: MDK'da uygulamadan gelen karar işlenirken yükle — `adım <no> onay` (taslak onayı ya da adım onayı), `epic <no> onay|red|yorum|figma` kararları, etki taslağının Figma'ya (Talk to Figma) kopyalanması. Karar yokken yükleme.
---

# Uygulamadan karar (etki taslağı onayı)

- `adım <no> onay` iki aşamalıdır; aşamayı adımda `- Figma:` satırının varlığı belirler:
  1. **Taslak onayı** (adımda `- Figma:` yok): Figma'daki panel tasarımının ("mdk paneli", `ov6dUo0vLvaZXGgBout9L2`) ilgili çerçevesini **Talk to Figma** ile kopyalayıp değişikliği kopyada yap, eskiyle yan yana koy (kotasız): `node mdk-figma.mjs durum` (gerekirse `start`), kullanıcıdan Figma'da "Talk to Figma (MDK, analitiksiz)" eklentisini açıp Connect demesini ve kanal adını iste, `join_channel`. Çerçeveler otomatik yerleşimli: koordinat değil sıra önemli (`set_parent` + `index`); var olan başlığı `clone_node` ile kopyalayıp metnini değiştir; Türkçe büyük harfli başlığı doğrudan büyük yaz (UPPER dönüşümü "İ"yi bozar). Sonucu `export_node_as_image` ile kontrol et. Adıma `- Figma: <değişen çerçevenin node-id'li url'i>` yaz, commit et. Uygulamanın Epic ekranı "Figma güncellendi · Figma'da aç" gösterir, düğme "Adımı onayla" olur. Resmi Figma MCP (`use_figma`) Starter+View'da ayda 20 çağrı: yalnız Talk to Figma çalışmıyorsa kullan; o da yoksa `generate_figma_design` (HTML yakalama, kotadan muaf) ile yeni sayfa.
  2. **Adım onayı** (adımda `- Figma:` var): adıma `- Onay: evet`, commit, `node mdk-adim.mjs <no>`.
- **Epic kararları** (`epic <no> <tür>`; uygulamanın Epic ekranından gelir):
  - `onay` → yukarıdaki akış. `red: <not>` / `yorum: <not>` → notu `epic/<no>/is.md`'ye ekle; yeniden tartıştır ya da yanıtla; onay sayılmaz.
  - `figma` ("Figma'da çiz") → Talk to Figma ile ilgili çerçeveyi/sayfayı `clone_node` ile kopyala, **orijinale dokunma**, değişikliği kopyada yap, solda eski sağda yeni yan yana yerleştir; `node mdk-epic.mjs figma <no> <url>`. Story düzeyindeki taslak onayında da artık orijinal güncellenmez, aynı kopya kuralı geçerlidir.
  UI'ı etkilemeyen adımda `- Figma:` beklenmez; ilk `onay` doğrudan adım onayıdır. `red: <not>` → `etki/` taslağını düzelt. `yorum:` → yanıtla ya da düzelt; onay sayılmaz.
