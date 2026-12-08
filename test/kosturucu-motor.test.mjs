// Kapı: PLAN adım 327 — ana kopya koşturucuları (mdk-adim, mdk-rol) story sonucunu motora yazar.
// Geçen story: commit'ten önce `uygula(…, { sahne: true })` ile story_basladi + story_gecti (veri.no = N) yazılır;
//   günlük yoksa önce `ilklendir`. Olay ve izdüşüm story commit'inin içindedir, konu değişmez.
// Başarısız koşu (mdk-adim çıkış ≠ 0, deneme geri alındıktan sonra): story_basarisiz olayı tek commit'le
//   ("adım N: başarısız (<neden>)") yazılır; ağaç temiz kalır, sonraki koşu yine başlayabilir (basarisiz → kosuyor).
// MDK_PLAN_DOKUNMA=1 (worktree) → olay yazılmaz. Numaralı Epic'te olmayan story → motor atlanır, koşu eskisi gibi.
import assert from 'node:assert/strict';
import { KOK, commit, depo, existsSync, gecici, git, join, kos, oku, stub, writeFileSync } from './yardim.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';

const ADIM = join(KOK, 'mdk-adim.mjs');
const ROL = join(KOK, 'mdk-rol.mjs');
const KAPI = `node -e "process.exit(require('fs').existsSync('cikti.txt')?0:1)"`;
const planEpic = (model) => `Yürütücü: opencode\nModeller: ${model}\n\n## Epic 9 — Motor\n- Durum: gelistirme\n\n- [ ] 1. İş\n  - Kapı: \`${KAPI}\`\n`;
const planSiz = (model) => `Yürütücü: opencode\nModeller: ${model}\n\n## K\n- [ ] 1. İş\n  - Kapı: \`${KAPI}\`\n`;
const YAZ = "yaz('cikti.txt', 'x\\n');";

function kur(planMetni, govde) {
  const T = gecici(), R = join(T, 'repo');
  depo({ 'PLAN.md': planMetni }, { R });
  const OC = stub(T, govde);
  commit(R, 'ilk');
  return { T, R, env: { STUB_DIR: T, MDK_OPENCODE: OC, POLL: '1', DENEME: '1', SURE: '30', MDK_KILIT: join(T, 'kilit'), MDK_GECICI_BEKLE_MS: '50', MDK_HAKEM: '0' } };
}
const adim = (E, ek = {}) => kos(ADIM, ['1'], { cwd: E.R, env: { ...E.env, ...ek } });
const olaylar = (R) => olaylariOku(R).olaylar;
const story1 = (R, tur) => olaylar(R).filter((o) => o.tur === tur && Number(o.veri?.no) === 1);
const konu = (R) => git(R, 'log', '-1', '--format=%s').stdout.trim();
const dosyalar = (R) => git(R, 'show', '--name-only', '--format=', 'HEAD').stdout.trim().split('\n').filter(Boolean);
const temiz = (R) => git(R, 'status', '--porcelain').stdout.trim() === '';
const storyDurum = (R) => { const s = indirge(olaylar(R)).storyler; return (Array.isArray(s) ? s.find((x) => x.no === 1) : s?.[1])?.durum; };

// Senaryo 1: mdk-adim ile geçen story → story_gecti olayı ve [x] aynı commit'te, konu korunur.
{
  const E = kur(planEpic('m/a'), YAZ);
  const r = adim(E);
  assert.equal(r.kod, 0, 'Senaryo 1: çıkış 0\n' + r.cikti);
  assert.match(konu(E.R), /^adım 1: İş \(m\/a, deneme 1\)$/, 'Senaryo 1: commit konusu korunmalı: ' + konu(E.R));
  assert.equal(story1(E.R, 'story_gecti').length, 1, 'Senaryo 1: story_gecti olayı yazılmalı');
  assert.ok(dosyalar(E.R).includes('.mdk/olaylar.jsonl'), 'Senaryo 1: olay günlüğü story commit\'inde olmalı: ' + dosyalar(E.R));
  assert.match(oku(join(E.R, 'PLAN.md')), /^- \[x\] 1\. İş$/m, 'Senaryo 1: PLAN\'da [x]');
  assert.equal(storyDurum(E.R), 'gecti', 'Senaryo 1: indirgenmiş durumda story geçti');
  assert.ok(temiz(E.R), 'Senaryo 1: ağaç temiz');
}

// Senaryo 2: başarısız koşu → geri alınır, story_basarisiz olayı commit'li kalır; ardından yeniden koşu geçer.
{
  const E = kur(planEpic('m/a'), "if (!fs.existsSync(D + '/gecsin')) {} else " + YAZ);
  const r = adim(E);
  assert.notEqual(r.kod, 0, 'Senaryo 2: kapı kırmızı → çıkış ≠ 0\n' + r.cikti);
  assert.ok(!existsSync(join(E.R, 'cikti.txt')), 'Senaryo 2: deneme geri alınmalı');
  assert.equal(story1(E.R, 'story_basarisiz').length, 1, 'Senaryo 2: story_basarisiz olayı yazılmalı ve geri almada silinmemeli');
  assert.match(konu(E.R), /^adım 1: başarısız/, 'Senaryo 2: başarısızlık olayı "adım 1: başarısız …" commit\'inde: ' + konu(E.R));
  assert.ok(temiz(E.R), 'Senaryo 2: ağaç temiz (sonraki koşu başlayabilmeli)');
  assert.match(oku(join(E.R, 'PLAN.md')), /^- \[ \] 1\. İş$/m, 'Senaryo 2: PLAN\'da story açık kalır');
  writeFileSync(join(E.T, 'gecsin'), '1');
  const r2 = adim(E);
  assert.equal(r2.kod, 0, 'Senaryo 2: başarısızlıktan sonra yeniden koşu geçmeli\n' + r2.cikti);
  assert.equal(storyDurum(E.R), 'gecti', 'Senaryo 2: yeniden koşudan sonra story geçti');
}

// Senaryo 3: MDK_PLAN_DOKUNMA=1 → story geçer ama olay yazılmaz.
{
  const E = kur(planEpic('m/a'), YAZ);
  const r = adim(E, { MDK_PLAN_DOKUNMA: '1' });
  assert.equal(r.kod, 0, 'Senaryo 3: çıkış 0\n' + r.cikti);
  assert.ok(!existsSync(join(E.R, '.mdk', 'olaylar.jsonl')), 'Senaryo 3: worktree kipinde olay günlüğü yazılmamalı');
}

// Senaryo 4: mdk-rol kodcu ile geçen story → olay aynı commit'te, konu "(model, rol kodcu)".
{
  const T = gecici(), R = join(T, 'proje');
  const yur = join(T, 'yur.json');
  writeFileSync(yur, JSON.stringify({ varsayilan: 'cc', liste: [{ ad: 'cc', baslik: 'Test', planlayici: ['claude', '-p', '{istem}'], roller: { kodcu: 'claude/ucuz' } }] }));
  const claude = join(T, 'claude.mjs');
  writeFileSync(claude, "import fs from 'node:fs'; fs.writeFileSync('cikti.txt', 'tamam');\n");
  depo({ 'PLAN.md': planEpic('m/a') }, { R });
  commit(R, 'ilk');
  const r = kos(ROL, ['kodcu', '1'], { cwd: R, env: { STUB_DIR: T, MDK_CLAUDE: claude, MDK_YURUTUCULER: yur, ILK: '30', SURE: '60' } });
  assert.equal(r.kod, 0, 'Senaryo 4: çıkış 0\n' + r.cikti);
  assert.equal(konu(R), 'adım 1: İş (claude/ucuz, rol kodcu)', 'Senaryo 4: konu korunmalı');
  assert.equal(story1(R, 'story_gecti').length, 1, 'Senaryo 4: story_gecti olayı yazılmalı');
  assert.ok(dosyalar(R).includes('.mdk/olaylar.jsonl'), 'Senaryo 4: olay rol commit\'inde olmalı');
  assert.ok(temiz(R), 'Senaryo 4: ağaç temiz');
}

// Senaryo 3 (Epic dışı): numaralı Epic'te olmayan story → koşu eskisi gibi geçer, motor hata vermez.
{
  const E = kur(planSiz('m/a'), YAZ);
  const r = adim(E);
  assert.equal(r.kod, 0, 'Senaryo 3 (Epic dışı): Epic\'siz story de geçmeli\n' + r.cikti);
  assert.match(konu(E.R), /^adım 1: İş \(m\/a, deneme 1\)$/, 'Senaryo 3 (Epic dışı): konu korunmalı');
  assert.ok(temiz(E.R), 'Senaryo 3 (Epic dışı): ağaç temiz');
}

console.log('kosturucu-motor ok');
