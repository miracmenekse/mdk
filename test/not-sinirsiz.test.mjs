// Kapı (adım 284): karar notları ve persona alanlarında sunucu sınırları kalkar.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { kararEkle } from '../panel/karar.mjs';
import { takimDenetle } from '../panel/persona.mjs';
import { baslat } from '../panel/sunucu.mjs';

const PLAN = 'Yürütücü: opencode\n\n## Epic 7\n- [ ] 1. İş\n  - Kapı: `true`\n';

// Verilen uzunlukta, satır sonu içeren ve baş/son karakteri boşluk olmayan metin.
function cokSatirli(uzunluk) {
  let s = '';
  while (s.length < uzunluk) s += s.length % 40 === 0 ? '\n' : 'y';
  s = s.slice(0, uzunluk);
  return 'B' + s.slice(1, -1) + 'B';
}

function gonder(port, yol, govde) {
  const veri = typeof govde === 'string' ? govde : JSON.stringify(govde);
  return new Promise((coz, ret) => {
    const r = request(
      {
        host: '127.0.0.1',
        port,
        path: yol,
        method: 'POST',
        headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(veri) },
      },
      (y) => {
        let t = '';
        y.on('data', (p) => (t += p));
        y.on('end', () => coz({ durum: y.statusCode, govde: t }));
      },
    );
    r.on('error', ret);
    r.end(veri);
  });
}

const A = mkdtempSync(join(tmpdir(), 'not-sinirsiz-a-'));
writeFileSync(join(A, 'PLAN.md'), PLAN);
const sA = await baslat(A, 0);
const kararDosya = join(A, 'etki', 'kararlar.jsonl');
const sonKarar = () =>
  readFileSync(kararDosya, 'utf8').trimEnd().split('\n').map((x) => JSON.parse(x)).at(-1);

// Senaryo 1: 20.000 karakterlik çok satırlı yorum etki/kararlar.jsonl'e tam metinle yazılır.
{
  const metin = cokSatirli(20000);
  assert.ok(metin.includes('\n'), 'metin çok satırlı olmalı');
  kararEkle(A, { epic: '7', tur: 'yorum', metin });
  const kayit = sonKarar();
  assert.equal(kayit.metin, metin, 'metin değiştirilmeden yazılmalı');
  assert.equal(kayit.metin.length, 20000, 'metin 20.000 karakter kalmalı');
}

// Senaryo 1 (sunucu): 20 KB'lık /api/karar gövdesi 200 döner ve metnin tamamı kaydedilir.
{
  const metin = cokSatirli(20000);
  const y = await gonder(sA.port, '/api/karar', { epic: '7', tur: 'yorum', metin });
  assert.equal(y.durum, 200, y.govde);
  const kayit = sonKarar();
  assert.equal(kayit.metin, metin, 'sunucu metnin tamamını yazmalı');
  assert.equal(kayit.metin.length, 20000);
}

await sA.kapat();

const B = mkdtempSync(join(tmpdir(), 'not-sinirsiz-b-'));
writeFileSync(join(B, 'PLAN.md'), PLAN);
mkdirSync(join(B, 'persona'));
const sB = await baslat(B, 0);

// Senaryo 2: 100 karakterlik ad ve 5.000 karakterlik optimize alanı kırpılmadan kabul edilir.
{
  const ad = 'A'.repeat(100);
  const optimize = 'o'.repeat(5000);
  const sonuc = takimDenetle({ personalar: [{ ad, optimize }] });
  assert.equal(sonuc.tamam, true, sonuc.hata);
  assert.equal(sonuc.takim.personalar[0].ad, ad, 'ad kırpılmamalı');
  assert.equal(sonuc.takim.personalar[0].ad.length, 100);
  assert.equal(sonuc.takim.personalar[0].optimize, optimize, 'optimize kırpılmamalı');
  assert.equal(sonuc.takim.personalar[0].optimize.length, 5000);
}

// Senaryo 2 (sunucu): takım kaydedilir; persona/takim.json iki alanı da kırpılmadan içerir.
{
  const ad = 'B'.repeat(100);
  const optimize = 'p'.repeat(5000);
  const y = await gonder(sB.port, '/api/persona-takim', { personalar: [{ ad, optimize }] });
  assert.equal(y.durum, 200, y.govde);
  const takim = JSON.parse(readFileSync(join(B, 'persona', 'takim.json'), 'utf8'));
  assert.equal(takim.personalar[0].ad, ad, 'kaydedilen ad kırpılmamalı');
  assert.equal(takim.personalar[0].optimize, optimize, 'kaydedilen optimize kırpılmamalı');
  assert.equal(takim.personalar[0].ad.length, 100);
  assert.equal(takim.personalar[0].optimize.length, 5000);
}

// Senaryo 3: satır sonu ve art arda boşluk içeren persona adı tek satıra indirilir.
{
  const sonuc = takimDenetle({ personalar: [{ ad: '  Ürün \n\n Sahibi  Ekibi  ', optimize: 'o' }] });
  assert.equal(sonuc.tamam, true, sonuc.hata);
  assert.equal(sonuc.takim.personalar[0].ad, 'Ürün Sahibi Ekibi', 'ad tek satıra inmeli');
  assert.ok(!/\s{2,}/.test(sonuc.takim.personalar[0].ad), 'art arda boşluk kalmamalı');
}

// Senaryo 3 (sunucu): satır sonlu ad tek satıra inerek kaydedilir.
{
  const y = await gonder(sB.port, '/api/persona-takim', { personalar: [{ ad: 'Takım\nÜyesi', optimize: 'o' }] });
  assert.equal(y.durum, 200, y.govde);
  const takim = JSON.parse(readFileSync(join(B, 'persona', 'takim.json'), 'utf8'));
  assert.equal(takim.personalar[0].ad, 'Takım Üyesi', 'kaydedilen ad tek satır olmalı');
}

await sB.kapat();

// Senaryo 4: 5 MB'ı aşan karar gövdesi 413 döner; kararlar dosyası değişmez.
{
  const D = mkdtempSync(join(tmpdir(), 'not-sinirsiz-d-'));
  writeFileSync(join(D, 'PLAN.md'), PLAN);
  mkdirSync(join(D, 'etki'));
  const once = JSON.stringify({ ts: 1, epic: '7', tur: 'yorum', metin: 'mevcut' }) + '\n';
  writeFileSync(join(D, 'etki', 'kararlar.jsonl'), once);
  const sD = await baslat(D, 0);
  const metin = 'z'.repeat(5 * 1024 * 1024 + 10);
  const y = await gonder(sD.port, '/api/karar', { epic: '7', tur: 'yorum', metin });
  assert.equal(y.durum, 413, '5 MB üstü gövde 413 dönmeli');
  assert.equal(readFileSync(join(D, 'etki', 'kararlar.jsonl'), 'utf8'), once, 'kararlar dosyası değişmemeli');
  await sD.kapat();
}

console.log('not-sinirsiz.test ok');
