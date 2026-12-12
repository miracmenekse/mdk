// Kapı: PLAN.md adım 356 — Epic karar olayı, is.md kaydı, iletim kaydı ve çift iletim önlemi.
// Geçici git depolarında gerçek sunucu ve `karar-bekle.mjs` çalıştırılır; kaynak metni aranmaz.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { depo, commit, git, KOK } from './yardim.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';

const IS_22 = 'epic/22/is.md';
const IS_30 = 'epic/30/is.md';

const PLAN_22 = `## Epic 22 — Karar denemesi
- Durum: analiz
- Tartışma: epic/22
`;
const PLAN_30 = `## Epic 30 — İptal edilen
- Durum: iptal
- Tartışma: epic/30
`;

const p = (n) => String(n).padStart(2, '0');
const damga = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const duz = (s) => String(s).replace(/\r?\n/g, ' '); // yeni satırlar boşluğa düzleşir
const kararSatiri = (ts, tur, metin = '') => `- ${damga(ts)} · ${tur}${metin ? ': ' + duz(metin) : ''}`;

const commitSayisi = (R) => Number(git(R, 'rev-list', '--count', 'HEAD').stdout.trim());
const olaylar = (R) => olaylariOku(R).olaylar;
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const bekle = async (kosul, neden, ms = 8000) => {
  const son = Date.now() + ms;
  while (!kosul()) {
    if (Date.now() > son) throw new Error(neden);
    await uyu(50);
  }
};

// Geçici depoyu hazırlar ve ilk commit'i atar.
function depoKur(plan, dosyalar) {
  const R = depo({ 'PLAN.md': plan, ...dosyalar });
  commit(R, 'ilk');
  return R;
}

function post(kok, yol, govde) {
  return fetch(`${kok}${yol}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(govde),
  });
}

// is.md'deki `## Kararlar` bölümünün madde satırları
function kararSatirlari(icerik) {
  const i = icerik.lastIndexOf('## Kararlar');
  if (i < 0) return [];
  return icerik.slice(i).split('\n').map((s) => s.trimEnd()).filter((s) => s.startsWith('- '));
}

{
  // Senaryo 1: yorum kararı → epic_karar_alindi olayı, tek commit, is.md'de yeni Kararlar satırı
  const R = depoKur(PLAN_22, { [IS_22]: '# Epic 22 işi\n\nBaşlangıç.\n', 'epic/22/tartisma.json': '{}' });
  const s = await baslat(R, 0);
  const kok = `http://127.0.0.1:${s.port}`;
  try {
    const once = commitSayisi(R);
    const metin = 'kroki\nçizgisi kalın olsun';
    const y = await post(kok, '/api/karar', { epic: '22', tur: 'yorum', metin });
    assert.equal(y.status, 200, `Senaryo 1: yorum kararı kabul edilmeli (${y.status})`);

    await bekle(() => olaylar(R).some((o) => o.tur === 'epic_karar_alindi'), 'Senaryo 1: epic_karar_alindi olayı yazılmadı');
    await bekle(() => commitSayisi(R) === once + 1, 'Senaryo 1: tek yeni commit oluşmadı');

    const evler = olaylar(R).filter((o) => o.tur === 'epic_karar_alindi');
    assert.equal(evler.length, 1, 'Senaryo 1: tek epic_karar_alindi olayı olmalı');
    const ev = evler[0];
    assert.equal(ev.varlik, 'epic', "Senaryo 1: olayın varlik alanı 'epic' olmalı");
    assert.equal(Number(ev.veri.no), 22, 'Senaryo 1: olay Epic numarasını taşımalı');
    assert.equal(ev.veri.tur, 'yorum', 'Senaryo 1: olay karar türünü taşımalı');
    assert.equal(duz(ev.veri.metin), duz(metin), 'Senaryo 1: olay karar metnini taşımalı');
    assert.ok(Number.isInteger(ev.veri.ts), 'Senaryo 1: olay karar ts değerini taşımalı');

    const icerik = readFileSync(join(R, IS_22), 'utf8');
    assert.ok(icerik.startsWith('# Epic 22 işi'), 'Senaryo 1: is.md başı korunmalı');
    assert.equal(kararSatirlari(icerik).length, 1, 'Senaryo 1: yoksa ## Kararlar bölümü açılıp tek satır almalı');
    assert.equal(
      kararSatirlari(icerik)[0],
      kararSatiri(ev.veri.ts, 'yorum', metin),
      'Senaryo 1: satır biçimi, tarih ve yeni satır düzleştirmesi doğru olmalı',
    );
  } finally {
    await s.kapat();
  }
}

{
  // Senaryo 3: kaydedilmiş bir karar iletildi → karar_iletildi olayı ve /api/epic kararlar.iletildi
  const kayitOlaylari = [
    { seq: 1, ts: 1, tur: 'epic_acildi', varlik: 'epic', veri: { no: 22, storyler: [] }, aktor: 'goc', anahtar: 'goc:epic:22' },
    { seq: 2, ts: 2, tur: 'epic_karar_alindi', varlik: 'epic', veri: { no: '22', ts: 1234, tur: 'yorum', metin: 'kayıtlı karar' }, aktor: 'insan', anahtar: 'test:karar:22:1234' },
  ].map((o) => JSON.stringify(o)).join('\n') + '\n';
  const R = depoKur(PLAN_22, { [IS_22]: '# Epic 22 işi\n', '.mdk/olaylar.jsonl': kayitOlaylari });
  const s = await baslat(R, 0);
  const kok = `http://127.0.0.1:${s.port}`;
  try {
    const ts = 1234;
    const y = await post(kok, '/api/karar-iletildi', { epic: '22', ts });
    assert.ok(y.status >= 200 && y.status < 300, `Senaryo 3: iletim kabul edilmeli (${y.status})`);
    await bekle(
      () => olaylar(R).some((o) => o.tur === 'karar_iletildi' && Number(o.veri.ts) === ts),
      'Senaryo 3: karar_iletildi olayı yazılmadı',
    );
    const iy = olaylar(R).find((o) => o.tur === 'karar_iletildi' && Number(o.veri.ts) === ts);
    assert.equal(Number(iy.veri.no), 22, 'Senaryo 3: iletim olayı Epic numarasını taşımalı');

    const j = await (await fetch(`${kok}/api/epic?no=22`)).json();
    assert.ok(Array.isArray(j.kararlar), 'Senaryo 3: /api/epic yanıtı kararlar dizisi taşımalı');
    const k = j.kararlar.find((x) => Number(x.ts) === ts);
    assert.ok(k, 'Senaryo 3: kaydedilmiş karar /api/epic yanıtında olmalı');
    assert.equal(k.iletildi, true, 'Senaryo 3: iletildi kaydı true olmalı');
  } finally {
    await s.kapat();
  }
}

{
  // Senaryo 2: aynı Epic'e sırayla notlu red, onay ve figma → her biri için olay + is.md satırı, Epic durumu değişmez
  const R = depoKur(PLAN_22, { [IS_22]: '# Epic 22 işi\n', 'epic/22/tartisma.json': '{}' });
  const s = await baslat(R, 0);
  const kok = `http://127.0.0.1:${s.port}`;
  try {
    const kararlar = [
      { tur: 'red', metin: 'kutu solda kalsın' },
      { tur: 'onay', metin: '' },
      { tur: 'figma', metin: '' },
    ];
    let satirSayisi = 0;
    for (const k of kararlar) {
      const once = commitSayisi(R);
      const oncekiOlay = olaylar(R).filter((o) => o.tur === 'epic_karar_alindi' && o.veri.tur === k.tur).length;
      const y = await post(kok, '/api/karar', { epic: '22', ...k });
      assert.equal(y.status, 200, `Senaryo 2: ${k.tur} kararı kabul edilmeli (${y.status})`);
      await bekle(
        () => olaylar(R).filter((o) => o.tur === 'epic_karar_alindi' && o.veri.tur === k.tur).length === oncekiOlay + 1,
        `Senaryo 2: ${k.tur} için olay yazılmadı`,
      );
      await bekle(() => commitSayisi(R) === once + 1, `Senaryo 2: ${k.tur} için tek commit oluşmadı`);

      const ev = olaylar(R).filter((o) => o.tur === 'epic_karar_alindi' && o.veri.tur === k.tur).at(-1);
      satirSayisi += 1;
      const satirlar = kararSatirlari(readFileSync(join(R, IS_22), 'utf8'));
      assert.equal(satirlar.length, satirSayisi, `Senaryo 2: ${k.tur} sonrası is.md satır sayısı artmalı`);
      assert.equal(
        satirlar.at(-1),
        kararSatiri(ev.veri.ts, k.tur, k.metin),
        `Senaryo 2: ${k.tur} için is.md satırı doğru olmalı`,
      );
      assert.equal(
        indirge(olaylar(R)).epicler[22]?.durum,
        'analiz',
        `Senaryo 2: ${k.tur} Epic durumunu değiştirmemeli`,
      );
    }
  } finally {
    await s.kapat();
  }
}

{
  // Senaryo 4: iptal edilmiş Epic'e karar → 404, iletide iptal geçer, olay yazılmaz
  const iptalOlaylari = [
    { seq: 1, ts: 1, tur: 'epic_acildi', varlik: 'epic', veri: { no: 30, storyler: [] }, aktor: 'goc', anahtar: 'goc:epic:30' },
    { seq: 2, ts: 2, tur: 'epic_iptal_edildi', varlik: 'epic', veri: { no: 30 }, aktor: 'insan', anahtar: 'epic_iptal_edildi:30' },
  ].map((o) => JSON.stringify(o)).join('\n') + '\n';
  const R = depoKur(PLAN_30, { [IS_30]: '# Epic 30 işi\n', '.mdk/olaylar.jsonl': iptalOlaylari });
  const s = await baslat(R, 0);
  const kok = `http://127.0.0.1:${s.port}`;
  try {
    const once = commitSayisi(R);
    const y = await post(kok, '/api/karar', { epic: '30', tur: 'yorum', metin: 'yine de' });
    const govde = await y.json().catch(() => ({}));
    assert.equal(y.status, 404, `Senaryo 4: iptal Epic'e karar 404 dönmeli (${y.status})`);
    assert.match(String(govde.hata ?? ''), /iptal/i, 'Senaryo 4: hata iletisinde iptal geçmeli');
    assert.equal(
      olaylar(R).filter((o) => o.tur === 'epic_karar_alindi').length,
      0,
      'Senaryo 4: karar olayı yazılmamalı',
    );
    assert.equal(commitSayisi(R), once, 'Senaryo 4: yeni commit oluşmamalı');
  } finally {
    await s.kapat();
  }
}

{
  // Senaryo 5: iletilmiş karar `karar-bekle --bir-kez` çıktısında basılmaz; işaret yine ilerler
  const R = depo({});
  mkdirSync(join(R, 'etki'), { recursive: true });
  mkdirSync(join(R, '.mdk'), { recursive: true });
  writeFileSync(
    join(R, 'etki', 'kararlar.jsonl'),
    [
      { ts: 2000, epic: '22', tur: 'yorum', metin: 'yeni olan' },
      { ts: 3000, epic: '22', tur: 'yorum', metin: 'iletildi olan' },
    ].map((k) => JSON.stringify(k)).join('\n') + '\n',
  );
  const olay = (seq, tur, veri, anahtar) => ({ seq, ts: seq, tur, varlik: 'epic', veri, aktor: 'insan', anahtar });
  writeFileSync(
    join(R, '.mdk', 'olaylar.jsonl'),
    [
      olay(1, 'epic_acildi', { no: 22, storyler: [] }, 'goc:epic:22'),
      olay(2, 'epic_karar_alindi', { no: '22', ts: 2000, tur: 'yorum', metin: 'yeni olan' }, 'epic_karar_alindi:22:2000'),
      olay(3, 'epic_karar_alindi', { no: '22', ts: 3000, tur: 'yorum', metin: 'iletildi olan' }, 'epic_karar_alindi:22:3000'),
      olay(4, 'karar_iletildi', { no: '22', ts: 3000 }, 'karar_iletildi:22:3000'),
    ].map((o) => JSON.stringify(o)).join('\n') + '\n',
  );

  const r = spawnSync(process.execPath, [join(KOK, 'karar-bekle.mjs'), R, '--bir-kez'], {
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.equal(r.status, 0, `Senaryo 5: karar-bekle çıkış 0 olmalı: ${r.stderr}`);
  assert.ok(r.stdout.includes('yeni olan'), `Senaryo 5: iletilmemiş karar basılmalı: ${JSON.stringify(r.stdout)}`);
  assert.ok(!r.stdout.includes('iletildi olan'), `Senaryo 5: iletilmiş karar basılmamalı: ${JSON.stringify(r.stdout)}`);
  assert.equal(
    readFileSync(join(R, 'etki', '.karar-okundu'), 'utf8').trim(),
    '3000',
    "Senaryo 5: işaret iletildi kararı atlarken de en büyük ts'e ilerlemeli",
  );
}

console.log('epic-karar-olay.test ok');
