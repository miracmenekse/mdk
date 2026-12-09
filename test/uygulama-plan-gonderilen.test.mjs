// Kapı (adım 351): gönderilen plan (epic/<no>/plan-gonderilen.md) saklanır, Epic belgesinde görünür,
// "Planı onayla" düğmesi `node mdk-epic.mjs plan-onay <no>` çalıştırır; SSE plan-gonderilen.md değişikliğini yayar.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { baslat } from '../panel/sunucu.mjs';
import { planYapisi } from '../panel/plan-yapi.mjs';
import { KOK, commit, depo, kos, oku } from './yardim.mjs';

const BETIK = join(KOK, 'mdk-epic.mjs');

const PLAN_MD = `Yürütücü: opencode

## Epic 8 — Gönderilen plan
- Durum: analiz

## Sonraki iyileştirmeler
- bir madde
`;

const PLAN_METNI = `# Plan

## Bağlam
Panelde gönderilen plan görünsün.

## Story'ler

- [ ] 13. Story 13 başlığı
  - Kabul: Verilen a13, olunca b, beklenen c
  - Ne: \`dosya13.mjs\` yazılır
  - Kapı: \`node test/s13.test.mjs\`

## Hazır çözüm
- Aranan: x; bulunan: y; neden yetmedi: z

## Sadelik öngörüsü
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0
- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0
`;

const YAPI = planYapisi(PLAN_METNI);

const geciciKok = (ad) => {
  const kok = mkdtempSync(join(tmpdir(), ad));
  writeFileSync(join(kok, 'PLAN.md'), PLAN_MD);
  mkdirSync(join(kok, 'epic', '8'), { recursive: true });
  writeFileSync(join(kok, 'epic', '8', 'is.md'), '# iş\n');
  return kok;
};

const taban = (s) => `http://127.0.0.1:${s.port}`;

// Senaryo 1: epic/<no>/plan-gonderilen.md varsa /api/epic `gonderilen: { yapi }` verir; dosya yoksa alan null olur.
{
  const kok = geciciKok('mdk-plan-gonderilen-api-');
  writeFileSync(join(kok, 'epic', '8', 'plan-gonderilen.md'), PLAN_METNI);
  const s = await baslat(kok, 0);
  try {
    const r = await fetch(`${taban(s)}/api/epic?no=8`);
    assert.equal(r.status, 200, 'Senaryo 1: /api/epic 200 dönmeli');
    const j = await r.json();
    assert.ok(j.gonderilen && typeof j.gonderilen === 'object', 'Senaryo 1: gonderilen nesnesi gelmeli');
    assert.ok(j.gonderilen.yapi && typeof j.gonderilen.yapi === 'object', 'Senaryo 1: gonderilen.yapi planYapisi ile kurulmalı');
    assert.ok(Array.isArray(j.gonderilen.yapi.storyler), 'Senaryo 1: gonderilen.yapi.storyler dizi olmalı');
    assert.ok(j.gonderilen.yapi.storyler.length > 0, 'Senaryo 1: gonderilen.yapi.storyler.length > 0 olmalı');
    assert.equal(j.gonderilen.yapi.storyler[0].baslik, 'Story 13 başlığı', 'Senaryo 1: story başlığı planYapisi ile gelmeli');

    rmSync(join(kok, 'epic', '8', 'plan-gonderilen.md'));
    const r2 = await fetch(`${taban(s)}/api/epic?no=8`);
    assert.equal(r2.status, 200, 'Senaryo 1: dosya silindikten sonra /api/epic 200 dönmeli');
    const j2 = await r2.json();
    assert.equal(j2.gonderilen, null, 'Senaryo 1: plan-gonderilen.md yoksa gonderilen null olmalı');
  } finally {
    await s.kapat();
  }
}

// Senaryo 2: planBolumuHtml({gonderilen}) "Gönderilen plan" kartlarını ve data-plan-onay düğmesini çizer;
// onaylı plan da verilirse gönderilen plan çizilmez.
{
  const { planBolumuHtml } = await import('../uygulama/ekran/epic.mjs');
  assert.equal(typeof planBolumuHtml, 'function', 'Senaryo 2: planBolumuHtml dışa açılmalı');
  const gonderilen = { yapi: YAPI };
  const h = planBolumuHtml({ gonderilen });
  assert.match(h, /data-plan-onay/, 'Senaryo 2: gönderilen plan onay düğmesi (data-plan-onay) çizilmeli');
  assert.match(h, /Gönderilen plan/, 'Senaryo 2: "Gönderilen plan" kartları çizilmeli');
  assert.match(h, /Story 13 başlığı/, 'Senaryo 2: gönderilen plan story kartı çizilmeli');

  const onayli = { yapi: YAPI };
  const h2 = planBolumuHtml({ gonderilen, onayli });
  assert.doesNotMatch(h2, /data-plan-onay/, 'Senaryo 2: onaylı plan varken onay düğmesi çizilmez');
  assert.doesNotMatch(h2, /Gönderilen plan/, 'Senaryo 2: onaylı plan varken gönderilen plan çizilmez');
  assert.match(h2, /Onaylanan plan/, 'Senaryo 2: onaylı plan katlanır bölümde çizilir');
}

// Senaryo 3: POST /api/plan-onay {epic} sunucuda `node mdk-epic.mjs plan-onay <no>` çalıştırır; çıkış 0 ise
// {tamam:true}, gönderilmiş plan epic/<no>/plan.md olarak yazılır.
{
  const R = depo({ 'PLAN.md': PLAN_MD, 'epic/8/is.md': '# iş\n' });
  commit(R, 'ilk');
  const planYolu = join(R, '..', 'gonderilen-plan.md');
  writeFileSync(planYolu, PLAN_METNI);
  const g = kos(BETIK, ['plan-gonder', '8', planYolu], { cwd: R });
  assert.equal(g.kod, 0, 'Senaryo 3: gönderim hazırlığı başarılı olmalı\n' + g.cikti);
  assert.ok(existsSync(join(R, 'epic', '8', 'plan-gonderilen.md')), 'Senaryo 3: gönderilen plan dosyaya yazılmalı');

  const s = await baslat(R, 0);
  try {
    const r = await fetch(`${taban(s)}/api/plan-onay`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ epic: 8 }),
    });
    const j = await r.json();
    assert.equal(j.tamam, true, 'Senaryo 3: geçerli gönderilmiş plan onaylanmalı\n' + JSON.stringify(j));
    assert.ok(existsSync(join(R, 'epic', '8', 'plan.md')), 'Senaryo 3: onayda epic/8/plan.md oluşmalı');
    assert.match(oku(join(R, 'epic', '8', 'plan.md')), /Story 13 başlığı/, "Senaryo 3: onaylanan plan plan.md'ye yazılmalı");
    assert.match(oku(join(R, 'PLAN.md')), /- \[ \] 13\. Story 13 başlığı/, "Senaryo 3: story PLAN.md'ye yazılmalı");
  } finally {
    await s.kapat();
  }
}

// Senaryo 3 (hata): gönderilmiş plan yokken komut çıkışı 0 değildir; yanıt {tamam:false, hata:<stderr ilk satırı>} olur.
{
  const R = depo({ 'PLAN.md': PLAN_MD, 'epic/8/is.md': '# iş\n' });
  commit(R, 'ilk');
  const s = await baslat(R, 0);
  try {
    const r = await fetch(`${taban(s)}/api/plan-onay`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ epic: 8 }),
    });
    const j = await r.json();
    assert.equal(j.tamam, false, 'Senaryo 3: gönderilmiş plan yokken tamam:false dönmeli\n' + JSON.stringify(j));
    assert.equal(typeof j.hata, 'string', 'Senaryo 3: hata alanı metin olmalı');
    assert.match(j.hata, /gönderilmiş plan|plan-gonderilen/, 'Senaryo 3: hata gönderilmiş plan eksikliğini söylemeli');
    assert.ok(!String(j.hata).includes('\n'), 'Senaryo 3: hata yalnız stderr ilk satırı olmalı');
    assert.ok(!existsSync(join(R, 'epic', '8', 'plan.md')), 'Senaryo 3: başarısız onayda plan.md oluşmamalı');
  } finally {
    await s.kapat();
  }
}

// Senaryo 3 (bozuk): gönderildikten sonra değişmiş (özet farklı) plan onaylanmaz.
{
  const R = depo({ 'PLAN.md': PLAN_MD, 'epic/8/is.md': '# iş\n' });
  commit(R, 'ilk');
  const planYolu = join(R, '..', 'gonderilen-plan.md');
  writeFileSync(planYolu, PLAN_METNI);
  const g = kos(BETIK, ['plan-gonder', '8', planYolu], { cwd: R });
  assert.equal(g.kod, 0, 'Senaryo 3: gönderim hazırlığı başarılı olmalı\n' + g.cikti);
  writeFileSync(join(R, 'epic', '8', 'plan-gonderilen.md'), PLAN_METNI.replace('Story 13 başlığı', 'Story 13 değişti'));

  const s = await baslat(R, 0);
  try {
    const r = await fetch(`${taban(s)}/api/plan-onay`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ epic: 8 }),
    });
    const j = await r.json();
    assert.equal(j.tamam, false, 'Senaryo 3: değişmiş gönderilmiş plan onaylanmamalı\n' + JSON.stringify(j));
    assert.equal(typeof j.hata, 'string', 'Senaryo 3: bozuk planda hata alanı metin olmalı');
    assert.match(j.hata, /değişmiş|yeniden gönder/, 'Senaryo 3: bozuk plan nedeni stderr ilk satırında olmalı');
    assert.ok(!existsSync(join(R, 'epic', '8', 'plan.md')), 'Senaryo 3: bozuk planda plan.md oluşmamalı');
  } finally {
    await s.kapat();
  }
}

// Senaryo 3 (SSE): epic/<no>/plan-gonderilen.md yazılınca panel sunucusu SSE olayı yayar.
{
  const kok = geciciKok('mdk-plan-gonderilen-sse-');
  const s = await baslat(kok, 0);
  try {
    const ev = await fetch(`${taban(s)}/olay`);
    const rd = ev.body.getReader();
    const dec = new TextDecoder();
    let tampon = '';
    let olaySayisi = 0;
    (async () => {
      try {
        while (true) {
          const { value, done } = await rd.read();
          if (done) break;
          tampon += dec.decode(value, { stream: true });
          olaySayisi = (tampon.match(/^data: /gm) || []).length;
        }
      } catch {}
    })();
    const bekle = async (n, neden) => {
      const son = Date.now() + 5000;
      while (olaySayisi < n) {
        if (Date.now() > son) throw new Error(neden);
        await new Promise((z) => setTimeout(z, 50));
      }
    };
    await bekle(1, 'Senaryo 3: ilk SSE olayı gelmedi');
    writeFileSync(join(kok, 'epic', '8', 'plan-gonderilen.md'), PLAN_METNI);
    await bekle(2, 'Senaryo 3: plan-gonderilen.md değişikliği SSE ile yayılmadı');
    await rd.cancel().catch(() => {});
  } finally {
    await s.kapat();
  }
}

// Senaryo 3 (düğme): data-plan-onay tıklaması api('/api/plan-onay', {epic}) çağırır; düğme yükleniyor olur,
// sonuç sağ bölmedeki sagBildirim (wa-callout) ile gösterilir.
{
  const { ekraniKur } = await import('../uygulama/ekran/ekran.mjs');

  const oge = () => {
    const o = {
      innerHTML: '', textContent: '', value: '', disabled: false, dataset: {}, attrs: {}, dinleyiciler: {},
      addEventListener(t, f) { (o.dinleyiciler[t] ||= []).push(f); },
      setAttribute(k, v) { o.attrs[k] = String(v); },
      removeAttribute(k) { delete o.attrs[k]; },
      hasAttribute(k) { return Object.prototype.hasOwnProperty.call(o.attrs, k); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      closest() { return null; },
      matches() { return false; },
      classList: { toggle() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {}, removeProperty() {} },
    };
    return o;
  };

  const kategori = { no: '8', ad: 'Epic 8 — Gönderilen plan', durum: 'analiz', adimlar: [] };
  const durum = { ad: 'mdk', plan: { ayarlar: {}, kategoriler: [kategori] }, gecmis: [], epikler: [], depo: { var: false }, claude: { var: false } };
  const elemanlar = { sol: oge(), orta: oge(), sag: oge(), durum: oge() };
  const bildirim = oge();
  elemanlar.sag.querySelector = (sel) => (sel === '.sag-bildirim' ? bildirim : null);

  const cagrilar = [];
  let planOnayCoz = null;
  const planOnaySozu = new Promise((c) => { planOnayCoz = c; });
  const mdk = {
    api: async (yol, govde) => {
      cagrilar.push({ yol, govde });
      if (yol === '/api/durum') return structuredClone(durum);
      if (yol.startsWith('/api/maliyet')) return { ay: '2026-12', abonelikler: [] };
      if (yol === '/api/orca') return { hazir: false };
      if (yol.startsWith('/api/epic-is')) return { no: kategori.no, is: '# iş', oturum: true };
      if (yol.startsWith('/api/epic?')) {
        return { no: '8', tartisma: null, plan: null, is: '# iş', taslak: null, onayli: null, gonderilen: { yapi: YAPI }, deterministik: null };
      }
      if (yol === '/api/plan-onay') return planOnaySozu;
      return { tamam: true };
    },
    olay: () => () => {},
  };
  const belge = { getElementById: (id) => elemanlar[id] ?? null, querySelector: () => null, addEventListener() {}, title: '' };

  const ekran = await ekraniKur({ belge, mdk });
  await ekran.epicSec('8');

  const tiklayicilar = elemanlar.sag.dinleyiciler.click ?? [];
  assert.ok(tiklayicilar.length > 0, 'Senaryo 3: sağ bölmede tıklama dinleyicisi olmalı');
  const hedef = {
    dataset: { planOnay: '1' },
    disabled: false,
    attrs: {},
    matches: () => false,
    hasAttribute: (k) => k === 'data-plan-onay' || Object.prototype.hasOwnProperty.call(hedef.attrs, k),
    setAttribute: (k, v) => { hedef.attrs[k] = String(v); },
    removeAttribute: (k) => { delete hedef.attrs[k]; },
    closest: () => hedef,
  };
  tiklayicilar[0]({ preventDefault() {}, target: { closest: () => hedef } });

  assert.equal(hedef.disabled, true, 'Senaryo 3: onay düğmesi yükleniyor durumuna geçmeli');
  assert.ok(Object.prototype.hasOwnProperty.call(hedef.attrs, 'loading'), 'Senaryo 3: düğme loading özniteliği taşımalı');
  assert.ok(
    cagrilar.some((c) => c.yol === '/api/plan-onay' && String(c.govde?.epic) === '8'),
    "Senaryo 3: api('/api/plan-onay', {epic}) çağrılmalı",
  );

  planOnayCoz({ tamam: true });
  await new Promise((z) => setTimeout(z, 200));
  assert.match(bildirim.innerHTML, /wa-callout/, 'Senaryo 3: onay sonucu sagBildirim ile gösterilmeli');
  assert.ok(bildirim.innerHTML.length > '<wa-callout></wa-callout>'.length, 'Senaryo 3: bildirim metni boş olmamalı');
}

console.log('uygulama-plan-gonderilen: tamam');
