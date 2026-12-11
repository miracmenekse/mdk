# Epic 78 — Pano ekranına MDK amblemi koy

## Bağlam
Yapılacaklar #34'ten gelen iş. Masaüstü uygulamasının Pano ekranı (`uygulama/ekran/pano.mjs`, `panoHtml`) bugün düz bir "Ne geliştirmek istiyorsun?" başlığıyla açılıyor; projede hiç amblem/logo dosyası yok. Kararlar (kullanıcıyla):
- Amblem **satır içi SVG** (dosya yok, CSP `img-src 'self' data:` ile sorun çıkmaz, dış kaynak yok).
- Konum: **başlığın üstünde, ortalı**, ~48px.
- Kapsam: **yalnız Pano** (pencere ikonu ayrı iş).
Renk vurgu tonu `var(--vurgu)` (#d97757); harfler `currentColor` ile açık/koyu temaya uyar. `panoHtml` hem ilk çizimde (veri yok) hem `yenile()`'de çağrıldığı için amblem her yeniden çizimde kalır. Yalın Kip: persona turu/etki krokisi yok.

## Senaryolar
1. Verilen Pano ekranı ilk kez açılıyor (veri henüz yok), olunca ekran çizilir, beklenen başlığın üstünde "MDK" amblemi görünür.
2. Verilen Pano veriyle yenileniyor (canlı güncelleme / Epic oluşturma sonrası), olunca ekran yeniden çizilir, beklenen amblem yerinde kalır ve tek kez görünür.
3. Verilen ekran okuyucu kullanan biri, olunca amblemin üzerine gelir, beklenen "MDK" olarak okunur (süs olarak atlanmaz, anlamsız şekil okunmaz).
4. Verilen uygulama açık ya da koyu temada, olunca Pano açılır, beklenen amblem her iki temada da görünür (harfler metin rengini, çerçeve vurgu rengini alır).
5. Verilen uygulamanın güvenlik politikası dış kaynağı engelliyor, olunca amblem çizilir, beklenen hiçbir dış dosya/adres istenmez (amblem sayfanın içinde gelir).

## Story'ler
(Biçim düzeltildi: alanlar iki boşluk girintili, her senaryo ayrı `Kabul:` satırı; Sadelik öngörüsü sayısal biçimde.)

- [ ] 355. Pano ekranında başlığın üstünde MDK amblemi
  - Kabul: Verilen Pano ilk kez açılıyor (veri yok), olunca ekran çizilir, beklenen "Ne geliştirmek istiyorsun?" başlığının hemen üstünde ortalı MDK amblemi görünür
  - Kabul: Verilen Pano veriyle yenileniyor, olunca ekran yeniden çizilir, beklenen amblem yerinde kalır ve bir kez görünür
  - Kabul: Verilen ekran okuyucu kullanan biri, olunca amblemin üzerine gelir, beklenen amblem "MDK" diye okunur
  - Kabul: Verilen uygulama açık ya da koyu temada, olunca Pano açılır, beklenen amblem her iki temada da görünür
  - Kabul: Verilen dış kaynağı engelleyen güvenlik politikası, olunca amblem çizilir, beklenen hiçbir dış dosya ya da adres istenmez
  - Ne: `uygulama/ekran/pano.mjs:48-116` — `export function panoAmblemHtml()` ekle: satır içi `<svg class="amblem" role="img" aria-label="MDK" viewBox="0 0 64 64" width="48" height="48">` (içinde `<title>MDK</title>`, vurgu renginde yuvarlak köşeli çerçeve `stroke="var(--vurgu)"`, ortada `fill="currentColor"` "MDK" `<text>`); `href`/`src`/`url(` içermez. `panoHtml` içinde `<div class="pano">` ile `<h1>` arasına `panoAmblemHtml()` koy. `uygulama/ekran/stil.css:28-30` — `.pano .amblem { display: block; margin: 0 auto 12px; color: var(--metin); }` ve `.pano h1 { text-align: center; }`.
  - Kapı: node -e "import('./uygulama/ekran/pano.mjs').then(m=>{const a=require('node:assert/strict'),fs=require('node:fs');for(const h of [m.panoHtml(null),m.panoHtml(m.panoVerisi({}),{ekler:true})]){const s=h.indexOf('<svg'),b=h.indexOf('<h1');a.ok(s>=0&&s<b,'amblem h1 üstünde');a.equal(h.split('<svg').length-1,1,'tek amblem');const svg=h.slice(s,h.indexOf('</svg>')+6);a.match(svg,/class=\"amblem\"/);a.match(svg,/role=\"img\"/);a.match(svg,/aria-label=\"MDK\"/);a.match(svg,/<title>MDK<\/title>/);a.match(svg,/currentColor/);a.doesNotMatch(svg,/href=|src=|url\(/,'dış kaynak yok')}a.equal(typeof m.panoAmblemHtml,'function');const c=fs.readFileSync('uygulama/ekran/stil.css','utf8');a.match(c,/\.amblem\s*\{[^}]*margin:[^;}]*auto/,'amblem ortalı');console.log('ok')})" && node test/uygulama-pano.test.mjs

## Hazır çözüm
`uygulama/ekran/pano.mjs` (kart tanımının altına):
```js
// MDK amblemi: satır içi SVG; dış kaynak yok, harfler metin rengini, çerçeve vurgu rengini alır.
export function panoAmblemHtml() {
  return `<svg class="amblem" role="img" aria-label="MDK" viewBox="0 0 64 64" width="48" height="48">
    <title>MDK</title>
    <rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke="var(--vurgu)" stroke-width="4"/>
    <text x="32" y="39" text-anchor="middle" font-size="18" font-weight="700" fill="currentColor" font-family="system-ui, sans-serif">MDK</text>
  </svg>`;
}
```
`panoHtml` içinde:
```js
<div class="pano">
  ${panoAmblemHtml()}
  <h1>Ne geliştirmek istiyorsun?</h1>
```
`uygulama/ekran/stil.css`:
```css
.pano .amblem { display: block; margin: 0 auto 12px; color: var(--metin); }
.pano h1 { margin: 0 0 16px; font-size: 22px; font-weight: 600; text-align: center; }
```
Not: SVG `stroke="var(--vurgu)"` sunum özniteliğinde CSS değişkeni Chromium/Electron'da çalışır; çalışmazsa `style="stroke: var(--vurgu)"` kullanılır (kapı bunu kısıtlamaz).

Doğrulama (story geçince, planlayıcı): masaüstü uygulamasında (Electron) Pano'yu açıp açık ve koyu temada ekran görüntüsü al (amblem ortalı, başlığın üstünde, çerçeve turuncu); push öncesi tam `node test/hepsi.mjs` yeşil.

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: yalnız görsel amblem)
- Kod: dosya 2, satır ~15, yeni dosya 0, yeni bağımlılık 0
- Sadeleştirme: gerek yok (düşük); pencere ikonu bilerek kapsam dışı, `panoAmblemHtml` tek çağrıyla `panoHtml`'e eklenir, `yenile()`/`panoBagla()` değişmez.
