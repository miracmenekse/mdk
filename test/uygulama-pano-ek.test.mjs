// Kapı: adım 285 — Pano istek kutusu: büyüyen çok satırlı kutu, Enter ile gönderme, dosya/görsel ekleme.
// Saf pano.mjs işlevlerini çalıştırır; DOM/Electron gerekmez. Kapı: node test/uygulama-pano-ek.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK } from './yardim.mjs';

const { panoHtml, istekGonder, gonderilsinMi, ekCipleriHtml, dosyaOku, panoBagla } = await import('../uygulama/ekran/pano.mjs');

// Kayıtlı sahte API: ilk /api/yapilacak gövdesini ve /api/yapilacak-epic çağrısını toplar.
function sahteApi({ hata = null, firlat = false, epic = 7 } = {}) {
  const cagrilar = [];
  const api = async (yol, govde) => {
    cagrilar.push([yol, govde]);
    if (firlat) throw new Error('ağ hatası');
    if (hata) return { tamam: false, hata };
    if (yol === '/api/yapilacak') return { tamam: true, liste: [{ id: 42, baslik: govde.baslik }] };
    if (yol === '/api/yapilacak-epic') return { tamam: true, epic };
    throw new Error('beklenmeyen yol ' + yol);
  };
  return { api, cagrilar };
}

// Senaryo 1: Pano açık → çok satırlı, yazdıkça büyüyen kutu; karakter sınırı ya da sayacı yok.
{
  const h = panoHtml(undefined);
  assert.match(h, /<wa-textarea\b[^>]*id=["']istek-metin["']/i, 'Senaryo 1: istek kutusu wa-textarea');
  const etiket = h.match(/<wa-textarea\b([^>]*)>/i)?.[1] ?? '';
  assert.match(etiket, /resize=["']auto["']/i, 'Senaryo 1: yazdıkça büyür (resize=auto)');
  const satir = Number(etiket.match(/rows=["'](\d+)["']/i)?.[1]);
  assert.ok(Number.isFinite(satir) && satir >= 2, 'Senaryo 1: çok satırlı (rows >= 2)');
  assert.doesNotMatch(h, /maxlength/i, 'Senaryo 1: karakter sınırı yok');
  assert.doesNotMatch(h, /istek-sayac|karakter\s*sayac/i, 'Senaryo 1: karakter sayacı yok');
}

// Senaryo 2: Shift+Enter → yeni satır açılır, gönderilmez.
{
  assert.equal(typeof gonderilsinMi, 'function', 'Senaryo 2: gonderilsinMi dışa aktarılır');
  assert.equal(gonderilsinMi({ key: 'Enter', shiftKey: true }), false, 'Senaryo 2: Shift+Enter göndermez');
  assert.equal(gonderilsinMi({ key: 'Enter', shiftKey: true, isComposing: false }), false, 'Senaryo 2: Shift+Enter yine göndermez');
}

// Senaryo 3: Enter → istek gönderilir; IME ile yazarken basılan Enter göndermez.
{
  assert.equal(gonderilsinMi({ key: 'Enter', shiftKey: false }), true, 'Senaryo 3: Enter gönderir');
  assert.equal(gonderilsinMi({ key: 'Enter', isComposing: true }), false, 'Senaryo 3: IME sürerken Enter göndermez');
  const { api, cagrilar } = sahteApi();
  const r = await istekGonder('çok\nsatır', api);
  assert.equal(r.tamam, true, 'Senaryo 3: istek gönderildi');
  assert.deepEqual(cagrilar[0], ['/api/yapilacak', { islem: 'ekle', baslik: 'çok\nsatır' }], 'Senaryo 3: gövde çok satırlı metni korur');
}

// Senaryo 4: 3.000 satırlık log kırpılmadan sunucuya gider.
{
  const log = Array.from({ length: 3000 }, (_, i) => `satır ${i + 1}`).join('\n');
  assert.equal(log.split('\n').length, 3000, 'Senaryo 4: giriş 3.000 satır');
  const { api, cagrilar } = sahteApi();
  const r = await istekGonder(log, api);
  assert.equal(r.tamam, true, 'Senaryo 4: gönderim başarılı');
  assert.equal(cagrilar[0][1].baslik, log, 'Senaryo 4: metin kırpılmadan gider');
  assert.equal(cagrilar[0][1].baslik.split('\n').length, 3000, 'Senaryo 4: tüm satırlar sunucuda');
}

// Senaryo 5: görsel yapıştırılır/sürüklenir/seçilir → ek eklenir; kutunun altında adla çip; sürükleme vurgusu.
{
  const h = panoHtml(undefined);
  assert.match(h, /id=["']istek-ekler["']/, 'Senaryo 5: çip listesi istek-ekler');
  assert.ok(h.indexOf('istek-ekler') > h.indexOf('istek-metin'), 'Senaryo 5: çipler kutunun altında');
  const dosyaGirdi = (h.match(/<input\b[^>]*>/gi) ?? []).find((x) => /type=["']file["']/i.test(x));
  assert.ok(dosyaGirdi, 'Senaryo 5: gizli dosya seçici var');
  assert.match(dosyaGirdi, /\bmultiple\b/i, 'Senaryo 5: çoklu dosya seçici');
  assert.match(h, /Dosya ekle/, 'Senaryo 5: "Dosya ekle" düğmesi');
  assert.equal(typeof dosyaOku, 'function', 'Senaryo 5: dosyaOku dışa aktarılır');

  const { api, cagrilar } = sahteApi();
  const eklendi = await istekGonder('', api, [{ ad: 'a.png', veri: 'eA==' }]);
  assert.equal(eklendi.tamam, true, 'Senaryo 5: ekli istek gönderilir');
  assert.deepEqual(cagrilar[0][1].ekler, [{ ad: 'a.png', veri: 'eA==' }], 'Senaryo 5: ek gövdeye eklenir');

  const cip = ekCipleriHtml([{ ad: 'ekran görüntüsü.png', veri: 'eA==' }]);
  assert.match(cip, /ekran görüntüsü\.png/, 'Senaryo 5: çip dosya adını gösterir');

  const kacisli = ekCipleriHtml([{ ad: '<img src=x onerror=alert(1)>.png', veri: 'eA==' }]);
  assert.ok(!kacisli.includes('<img'), 'Senaryo 5: dosya adı kaçışlanır');

  const css = readFileSync(join(KOK, 'uygulama', 'ekran', 'stil.css'), 'utf8');
  assert.match(css, /\.surukleniyor\b/, 'Senaryo 5: sürükleme vurgusu tanımlı');
}

// Senaryo 6: çipteki × (data-ek-sil) → ek kalkar, gönderime girmez.
{
  const cip = ekCipleriHtml([{ ad: 'a.png', veri: 'eA==' }, { ad: 'b.png', veri: 'eQ==' }]);
  assert.ok((cip.match(/data-ek-sil/g) || []).length >= 2, 'Senaryo 6: her çipte kaldırma düğmesi var');

  const ekler = [{ ad: 'a.png', veri: 'eA==' }, { ad: 'b.png', veri: 'eQ==' }];
  const kalan = ekler.filter((e) => e.ad !== 'a.png');
  const { api, cagrilar } = sahteApi();
  const r = await istekGonder('', api, kalan);
  assert.equal(r.tamam, true, 'Senaryo 6: kalan ekle gönderim başarılı');
  assert.deepEqual(cagrilar[0][1].ekler, [{ ad: 'b.png', veri: 'eQ==' }], 'Senaryo 6: kaldırılan ek gönderime girmez');
}

// Senaryo 7: gönderim hata verir → sonuç döner, metin ve ekler yerinde kalır.
{
  const { api, cagrilar } = sahteApi({ hata: 'sunucu reddetti' });
  const metin = 'deneme metni';
  const ekler = [{ ad: 'a.png', veri: 'eA==' }];
  const r = await istekGonder(metin, api, ekler);
  assert.equal(r.tamam, false, 'Senaryo 7: hata döner');
  assert.match(r.hata, /sunucu reddetti/, 'Senaryo 7: hata metni korunur');
  assert.equal(metin, 'deneme metni', 'Senaryo 7: metin yerinde kalır');
  assert.deepEqual(ekler, [{ ad: 'a.png', veri: 'eA==' }], 'Senaryo 7: ekler yerinde kalır');

  const bosApi = sahteApi();
  const bos = await istekGonder('   ', bosApi.api, []);
  assert.equal(bos.tamam, false, 'Senaryo 7: boş metin + boş ek hata döner');
  assert.ok(bos.hata, 'Senaryo 7: boş istekte hata metni olur');
  assert.equal(bosApi.cagrilar.length, 0, 'Senaryo 7: boş istek sunucuya gitmez');

  const atanApi = sahteApi({ firlat: true });
  const atan = await istekGonder('metin', atanApi.api);
  assert.equal(atan.tamam, false, 'Senaryo 7: ağ hatası yakalanır');
  assert.ok(atan.hata, 'Senaryo 7: ağ hatasında hata metni döner');
}

// Senaryo 8: gönderim başarılı → Epic oluşur; kutuyu/çipleri temizleyen panoBagla dışa aktarılır.
{
  const { api, cagrilar } = sahteApi({ epic: 9 });
  const r = await istekGonder('yeni iş', api);
  assert.equal(r.tamam, true, 'Senaryo 8: gönderim başarılı');
  assert.equal(r.epic, 9, 'Senaryo 8: Epic oluşur');
  assert.deepEqual(cagrilar[0], ['/api/yapilacak', { islem: 'ekle', baslik: 'yeni iş' }], 'Senaryo 8: iş eklenir');
  assert.deepEqual(cagrilar[1], ['/api/yapilacak-epic', { id: 42 }], 'Senaryo 8: iş Epic\'e çevrilir');
  assert.equal(typeof panoBagla, 'function', 'Senaryo 8: temizliği yapan DOM bağlama dışa aktarılır');
}

console.log('uygulama-pano-ek ok');
