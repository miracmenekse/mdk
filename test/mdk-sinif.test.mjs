// Kapı: PLAN adım 336 — başarısızlık nedeni önce kuralla bulunur.
// mdk-sinif.mjs basarisizlikSinifla({ kapiCikti, sorun, kod }) → { secim, kural } | null (kural tablosu).
// mdk-karar basarisizlik: önce kural; kural yoksa YZ mdk-gorev (gorevCalistir) ile; kararmodel.jsonl'da kaynak: kural|yz.
import assert from 'node:assert/strict';
import { KOK, existsSync, gecici, join, kos, oku, stub, writeFileSync } from './yardim.mjs';
import { basarisizlikSinifla } from '../mdk-sinif.mjs';

const KARAR = join(KOK, 'mdk-karar.mjs');
const PLAN = '# Plan\n\nGörev karar: m/k1\n\n## Epic 1 — A\n- [ ] 1. x\n';
const girdiMetni = (kapi, sorun = '(yok)') => `Son kapı çıktısı:\n${kapi}\n\nSORUN.md:\n${sorun}\n\nAdım:\n- [ ] 1. x\n`;
function kur(girdi, govde) {
  const R = gecici('sinif-'), D = join(R, 'stub');
  writeFileSync(join(R, 'PLAN.md'), PLAN);
  writeFileSync(join(R, 'g.txt'), girdi);
  stub(D, govde);
  const r = kos(KARAR, ['basarisizlik', 'g.txt'], { cwd: R, env: { MDK_OPENCODE: join(D, 'opencode.mjs'), STUB_DIR: D } });
  const modeller = existsSync(join(D, 'modeller.log')) ? oku(join(D, 'modeller.log')).trim().split('\n').filter(Boolean) : [];
  const kayit = existsSync(join(R, 'kararmodel.jsonl')) ? JSON.parse(oku(join(R, 'kararmodel.jsonl')).trim().split('\n').pop()) : null;
  return { R, r, modeller, kayit };
}

// Senaryo 1: kapı çıktısında ERR_MODULE_NOT_FOUND → "ortam" kuralla, model çağrılmaz.
{
  const s = basarisizlikSinifla({ kapiCikti: "Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'zod' imported from /x/a.mjs", sorun: '', kod: 1 });
  assert.equal(s?.secim, 'ortam', 'Senaryo 1: ortam');
  const { r, modeller, kayit } = kur(girdiMetni("Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'zod'"), "metin('SEÇİM: model_zayif');");
  assert.equal(r.kod, 0, 'Senaryo 1: çıkış 0\n' + r.cikti);
  assert.deepEqual(modeller, [], 'Senaryo 1: model çağrılmamalı');
  assert.equal(kayit?.secim, 'ortam', 'Senaryo 1: kararmodel secim ortam');
  assert.equal(kayit?.kaynak, 'kural', 'Senaryo 1: kaynak kural');
}

// Senaryo 2: SORUN.md "test mantıksız" → kapı yanlış.
{
  const s = basarisizlikSinifla({ kapiCikti: 'AssertionError: 1 !== 2', sorun: 'Bu test mantıksız: a.mjs:3 ile test:5 çelişiyor.', kod: 1 });
  assert.equal(s?.secim, 'kapi_yanlis', 'Senaryo 2: kapi_yanlis (SORUN.md assertion\'dan önce gelir)');
}

// Senaryo 3: AssertionError → model zayıf.
{
  const s = basarisizlikSinifla({ kapiCikti: 'AssertionError [ERR_ASSERTION]: Senaryo 2: çıktı\n  actual: 1', sorun: '', kod: 1 });
  assert.equal(s?.secim, 'model_zayif', 'Senaryo 3: model_zayif');
}

// Senaryo 4: hiçbir kurala uymayan çıktı → karar modeli mdk-gorev ile çağrılır, kaynak yz.
{
  assert.equal(basarisizlikSinifla({ kapiCikti: 'garip bir şey oldu', sorun: '', kod: 1 }), null, 'Senaryo 4: kural yok → null');
  const { R, r, modeller, kayit } = kur(girdiMetni('garip bir şey oldu'), `metin('{"secim":"plan_belirsiz","gerekce":"adım iki yol bırakıyor"}');`);
  assert.equal(r.kod, 0, 'Senaryo 4: çıkış 0\n' + r.cikti);
  assert.deepEqual(modeller, ['m/k1'], 'Senaryo 4: karar modeli çağrılmalı');
  assert.equal(kayit?.secim, 'plan_belirsiz', 'Senaryo 4: modelin seçimi');
  assert.equal(kayit?.kaynak, 'yz', 'Senaryo 4: kaynak yz');
  assert.ok(existsSync(join(R, '.mdk-log', 'gorev.jsonl')), 'Senaryo 4: çağrı mdk-gorev üzerinden (gorev.jsonl kaydı)');
}

// Senaryo 5: sınıflama yapıldı → kararmodel.jsonl'da kaynak alanı (kural|yz) vardır.
{
  const { kayit } = kur(girdiMetni('AssertionError: x'), "metin('SEÇİM: ortam');");
  assert.ok(['kural', 'yz'].includes(kayit?.kaynak), 'Senaryo 5: kaynak alanı kural|yz olmalı: ' + JSON.stringify(kayit));
  assert.equal(kayit.kaynak, 'kural', 'Senaryo 5: AssertionError kuralla bulunur');
}

console.log('mdk-sinif ok');
