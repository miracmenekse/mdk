// Kapı (adım 283): Yapılacak iş sınırsız — başlık ilk satırdan, metnin tamamı ve ekler is.md'ye.
// Kullanım: node test/yapilacak-sinirsiz.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { baslat } from '../panel/sunucu.mjs';
import { yapilacakOku } from '../panel/yapilacak.mjs';
import { depo, commit, git, KOK } from './yardim.mjs';

const png = (etiket) => Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from(etiket),
]);
const PNG1 = png('birinci-png');
const PNG2 = png('ikinci-png');
const b64 = (b) => b.toString('base64');

const sunucuAc = async () => {
  const R = depo({ 'PLAN.md': '# MDK\n' });
  commit(R, 'ilk');
  const s = await baslat(R, 0);
  return { R, s, kok: `http://127.0.0.1:${s.port}` };
};

const yap = (kok, govde) => fetch(`${kok}/api/yapilacak`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(govde),
});

const yapEpic = (kok, govde) => fetch(`${kok}/api/yapilacak-epic`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(govde),
});

const oku = async (yanit) => {
  const metin = await yanit.text();
  try { return { metin, json: JSON.parse(metin) }; } catch { return { metin, json: null }; }
};

// Senaryo 1
{
  const ilkSatir = 'Uzun metin testi';
  const tamMetin = [ilkSatir, ...Array.from({ length: 4999 }, (_, i) => `satır ${i + 2}`)].join('\n');
  assert.equal(tamMetin.split('\n').length, 5000, 'metin 5.000 satır olmalı');
  const { R, s, kok } = await sunucuAc();
  try {
    const r = await yap(kok, { islem: 'ekle', baslik: tamMetin });
    const r1 = await oku(r);
    assert.equal(r.status, 200, `5.000 satırlık metin kabul edilmeli: ${r1.metin}`);
    const oge = yapilacakOku(R).at(-1);
    const e = await yapEpic(kok, { id: oge.id });
    const r2 = await oku(e);
    assert.equal(e.status, 200, `Epic'e çevrilmeli: ${r2.metin}`);
    const n = r2.json.epic;
    const basliklar = readFileSync(join(R, 'PLAN.md'), 'utf8').split(/\r?\n/)
      .filter((x) => x.startsWith(`## Epic ${n} — `));
    assert.equal(basliklar.length, 1, 'PLAN.md\'de tek Epic başlığı olmalı');
    const baslik = basliklar[0];
    assert.ok(baslik.includes(ilkSatir), 'başlık ilk satırdan olmalı');
    assert.ok(!baslik.includes('satır 2'), 'başlık yalnız ilk satırı içermeli');
    assert.ok(baslik.length <= 80, `Epic başlığı en çok 80 karakter olmalı (${baslik.length})`);
    const isIcerik = readFileSync(join(R, 'epic', String(n), 'is.md'), 'utf8');
    assert.ok(isIcerik.includes(tamMetin), 'is.md metnin tamamını eksiksiz içermeli');
  } finally {
    await s.kapat();
  }
}

// Senaryo 1
{
  const uzunSatir = 'kelime '.repeat(20).trim();
  assert.ok(uzunSatir.length > 80, 'sınanan ilk satır 80 karakterden uzun olmalı');
  const { R, s, kok } = await sunucuAc();
  try {
    const r = await yap(kok, { islem: 'ekle', baslik: `${uzunSatir}\nikinci satır` });
    const r1 = await oku(r);
    assert.equal(r.status, 200, `uzun ilk satır kabul edilmeli: ${r1.metin}`);
    const oge = yapilacakOku(R).at(-1);
    const e = await yapEpic(kok, { id: oge.id });
    const r2 = await oku(e);
    assert.equal(e.status, 200, `Epic'e çevrilmeli: ${r2.metin}`);
    const n = r2.json.epic;
    const basliklar = readFileSync(join(R, 'PLAN.md'), 'utf8').split(/\r?\n/)
      .filter((x) => x.startsWith(`## Epic ${n} — `));
    assert.equal(basliklar.length, 1, 'PLAN.md\'de tek Epic başlığı olmalı');
    const ozet = basliklar[0].slice(`## Epic ${n} — `.length);
    assert.ok(ozet.length <= 80, `özet en çok 80 karakter olmalı (${ozet.length})`);
    assert.ok(ozet.endsWith('…'), 'uzun özet … ile bitmeli');
    const isIcerik = readFileSync(join(R, 'epic', String(n), 'is.md'), 'utf8');
    assert.ok(isIcerik.includes(uzunSatir), 'is.md uzun ilk satırı eksiksiz içermeli');
  } finally {
    await s.kapat();
  }
}

// Senaryo 1
{
  const R = depo({ 'PLAN.md': '# MDK\n' });
  commit(R, 'ilk');
  const isDosyasi = join(R, 'is.md');
  writeFileSync(isDosyasi, '# a b\n');
  const r = spawnSync(process.execPath, [join(KOK, 'mdk-epic.mjs'), 'ac', 'a\nb', isDosyasi], {
    cwd: R,
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `mdk-epic ac çıkış 0 olmalı: ${r.stderr}`);
  const plan = readFileSync(join(R, 'PLAN.md'), 'utf8');
  assert.ok(plan.split(/\r?\n/).includes('## Epic 1 — a b'), 'ac, ad içindeki satır sonlarını teke indirmeli');
}

// Senaryo 2
{
  const { R, s, kok } = await sunucuAc();
  try {
    const r = await yap(kok, {
      islem: 'ekle',
      baslik: 'Ekli iş',
      ekler: [
        { ad: 'a.png', veri: b64(PNG1) },
        { ad: 'b.png', veri: b64(PNG2) },
      ],
    });
    const r1 = await oku(r);
    assert.equal(r.status, 200, `eklerle ekleme 200 dönmeli: ${r1.metin}`);
    const oge = yapilacakOku(R).at(-1);
    assert.equal(oge.ekler.length, 2, 'iki ek yolu yazılmalı');
    assert.ok(oge.ekler.every((p) => p.startsWith(`yapilacak-ek/${oge.id}/`)), 'ekler yapilacak-ek/<id>/ altında olmalı');
    assert.deepEqual(oge.ekler.map((p) => basename(p)).sort(), ['a.png', 'b.png'], 'ek adları korunmalı');
    const a = oge.ekler.find((p) => basename(p) === 'a.png');
    const b = oge.ekler.find((p) => basename(p) === 'b.png');
    assert.deepEqual(readFileSync(join(R, a)), PNG1, 'a.png bayt bayt aynı olmalı');
    assert.deepEqual(readFileSync(join(R, b)), PNG2, 'b.png bayt bayt aynı olmalı');
    assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', 'ekleme sonrası ağaç temiz olmalı');
    assert.equal(git(R, 'log', '-1', '--format=%s').stdout.trim(), `yapılacak: ekle #${oge.id}`, 'ekler yapilacaklar.json ile commit edilmeli');
    const commitDosyalar = git(R, 'show', '--name-only', '--format=', 'HEAD').stdout.split('\n').filter(Boolean);
    assert.ok(commitDosyalar.includes('yapilacaklar.json'), 'commit yapilacaklar.json içermeli');
    for (const p of oge.ekler) assert.ok(commitDosyalar.includes(p), `commit ${p} içermeli`);
    const e = await yapEpic(kok, { id: oge.id });
    const r2 = await oku(e);
    assert.equal(e.status, 200, `Epic'e çevrilmeli: ${r2.metin}`);
    const n = r2.json.epic;
    const isIcerik = readFileSync(join(R, 'epic', String(n), 'is.md'), 'utf8');
    assert.ok(/^## Ekler\s*$/m.test(isIcerik), 'is.md Ekler bölümü içermeli');
    const satirlar = isIcerik.split(/\r?\n/);
    for (const p of oge.ekler) assert.ok(satirlar.includes(`- ${p}`), `is.md ${p} yolunu listelemeli`);
  } finally {
    await s.kapat();
  }
}

// Senaryo 3
{
  const { R, s, kok } = await sunucuAc();
  try {
    const r = await yap(kok, {
      islem: 'ekle',
      baslik: 'Yol ekli iş',
      ekler: [{ ad: '../../etc/passwd', veri: b64(PNG1) }],
    });
    const r1 = await oku(r);
    assert.equal(r.status, 200, `yol içeren ek kaydedilmeli: ${r1.metin}`);
    const oge = yapilacakOku(R).at(-1);
    assert.equal(oge.ekler.length, 1, 'tek ek yolu yazılmalı');
    const p = oge.ekler[0];
    assert.ok(p.startsWith(`yapilacak-ek/${oge.id}/`), `ek yalnız yapilacak-ek/<id>/ içine yazılmalı: ${p}`);
    assert.ok(!p.includes('..'), `ek yolunda .. olmamalı: ${p}`);
    assert.equal(basename(p), 'passwd', 'ek adı güvenli basename olmalı');
    assert.deepEqual(readFileSync(join(R, p)), PNG1, 'ek içeriği bayt bayt aynı olmalı');
    assert.ok(!existsSync(join(R, 'etc', 'passwd')), 'depo içinde etc/passwd yazılmamalı');
    assert.ok(!existsSync(join(R, 'yapilacak-ek', 'etc', 'passwd')), 'yapilacak-ek dışına taşan yol yazılmamalı');
  } finally {
    await s.kapat();
  }
}

// Senaryo 4
{
  const { R, s, kok } = await sunucuAc();
  try {
    const r = await yap(kok, {
      islem: 'ekle',
      baslik: '',
      ekler: [{ ad: 'ilk.png', veri: b64(PNG1) }],
    });
    const r1 = await oku(r);
    assert.equal(r.status, 200, `yalnız ekli istek kabul edilmeli: ${r1.metin}`);
    const oge = yapilacakOku(R).at(-1);
    assert.equal(oge.baslik, 'Ek: ilk.png', 'başlık "Ek: <ilk dosya adı>" olmalı');
  } finally {
    await s.kapat();
  }
}

// Senaryo 5
{
  const { s, kok } = await sunucuAc();
  try {
    const r = await yap(kok, { islem: 'ekle', baslik: '', not: '' });
    const r1 = await oku(r);
    assert.equal(r.status, 400, `boş istek 400 dönmeli: ${r1.metin}`);
    assert.ok(r1.metin.includes('İstek boş olamaz'), 'boş istek hatası "İstek boş olamaz" olmalı');
  } finally {
    await s.kapat();
  }
}

// Senaryo 6
{
  const { R, s, kok } = await sunucuAc();
  try {
    const onceCommit = git(R, 'rev-list', '--count', 'HEAD').stdout.trim();
    const onceDosya = existsSync(join(R, 'yapilacaklar.json'))
      ? readFileSync(join(R, 'yapilacaklar.json'), 'utf8')
      : null;
    const buyuk = 'x'.repeat(50 * 1024 * 1024 + 1024);
    const r = await yap(kok, { islem: 'ekle', baslik: buyuk });
    assert.equal(r.status, 413, '50 MB üstü gövde 413 dönmeli');
    assert.equal(git(R, 'rev-list', '--count', 'HEAD').stdout.trim(), onceCommit, '413 sonrası commit sayısı değişmemeli');
    const sonraDosya = existsSync(join(R, 'yapilacaklar.json'))
      ? readFileSync(join(R, 'yapilacaklar.json'), 'utf8')
      : null;
    assert.equal(sonraDosya, onceDosya, '413 sonrası yapilacaklar.json değişmemeli');
  } finally {
    await s.kapat();
  }
}

console.log('yapilacak-sinirsiz.test ok');
