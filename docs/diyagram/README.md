# Diyagramlar / Diagrams

README'deki görseller [Archify](https://github.com/tt-a1i/archify) (Apache-2.0) ile üretilir. Her diyagramın Türkçe (`.tr`) ve İngilizce (`.en`) sürümü vardır.

| Dosya | Ne gösterir | Tür |
|---|---|---|
| `mimari.*` | Bileşenler: kim kime ne gönderir (Orca yolu) | architecture |
| `akis.*` | Sohbetten teslime bir story'nin yolu | sequence |
| `story-durum.*` | Bir story'nin durumları ve `mdk-orca.mjs kos` çıkış kodları | lifecycle |
| `is-akisi.*` | Bütün iş akışı; her kutu deterministik, kural önce ya da YZ diye etiketli | workflow |

- `*.json`: kaynak (elle düzenlenen tek dosya). Her kutu `sources` ile koddaki satırlara bağlıdır; `meta.repository.revision` GitHub'da var olan bir commit olmalı.
- `*.html`: etkileşimli sürüm (tarayıcıda aç: kutuya tıkla, açıklama ve koda bağlantı).
- `*.svg`: README'ye gömülen durağan görüntü.

## Güncelleme

Kod değişip diyagram eskidiğinde (ör. `mdk-orca.mjs` satırları kaydı):

```bash
git clone --depth 1 https://github.com/tt-a1i/archify /tmp/archify   # bir kez
export ARCHIFY_UPDATE_CHECK_DISABLED=1                               # dışarıya güncelleme sorgusu atmasın
A=/tmp/archify/archify/bin/archify.mjs
# JSON'u düzenle, revision'ı push edilmiş son commit yap, sonra:
node $A finalize architecture docs/diyagram/mimari.tr.json docs/diyagram/mimari.tr.html --repo-root . --quality showcase --json
rm docs/diyagram/mimari.tr.svg && node /tmp/archify/archify/bin/export-svg.mjs docs/diyagram/mimari.tr.html docs/diyagram/mimari.tr.svg light
```

Tür adları: `mimari` → `architecture`, `akis` → `sequence`, `story-durum` → `lifecycle`, `is-akisi` → `workflow`. SVG dışa aktarımı için Chrome gerekir (WSL'de yoksa yolunu `ARCHIFY_CHROME` ile ver). `*.delivery.json` ve `*.finalize-summary.json` makbuzları commit edilmez. `finalize` bir denetim geçmezse çıktıyı yazmaz; hata iletisi neyin düzeltileceğini söyler.
