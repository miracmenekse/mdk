// Kapı: PLAN adım 328 — işçi, paralel koşu ve geri alma da motora yazar.
// Ana dala alınan story: birleştirme kilidinin içinde, [x] commit'inden önce `uygula(…, { sahne: true })` ile
//   `story_birlesti` (veri.no = N); günlük yoksa önce `ilklendir`. Olay "[x] işaretlendi" commit'indedir,
//   worktree'de (story'nin kendi commit'lerinde) olay yazılmaz.
// Geri alma: `story_geri_alindi` → story yeniden "bekliyor", Epic "gelistirme"; olay "adım N geri alındı" commit'inde.
// Epic'in son story'si birleşince izdüşüm panodaki maddesini "bitti" yapar.
import assert from 'node:assert/strict';
import { KOK, commit, depo, gecici, git, join, kos, mkdirSync, oku, stub, writeFileSync } from './yardim.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';

const ISCI = join(KOK, 'mdk-isci.mjs');
const PARALEL = join(KOK, 'mdk-paralel.mjs');
const GERI = join(KOK, 'mdk-geri-al.mjs');
const VAR = (f) => `node -e "process.exit(require('fs').existsSync('${f}')?0:1)"`;

const olaylar = (R) => olaylariOku(R).olaylar;
const storyOlay = (R, tur, no) => olaylar(R).filter((o) => o.tur === tur && Number(o.veri?.no) === no);
const kayit = (m, no) => (Array.isArray(m) ? m.find((x) => x && (x.no === no || x.id === no)) : m?.[no]);
const durum = (R) => indirge(olaylar(R));
const temiz = (R) => git(R, 'status', '--porcelain').stdout.trim() === '';
const dosyalar = (R, ref) => git(R, 'show', '--name-only', '--format=', ref).stdout.trim().split('\n').filter(Boolean);
const konu = (R, ref = 'HEAD') => git(R, 'log', '-1', '--format=%s', ref).stdout.trim();

// sahte adım betiği (mdk-isci MDK_ADIM_BETIGI): worktree'de yeni.txt'i commit eder
function sahteBetik(T) {
  const yol = join(T, 'sahte-adim.mjs');
  writeFileSync(yol, `import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
writeFileSync('yeni.txt', 'yeni\\n');
spawnSync('git', ['add', '-A']);
spawnSync('git', ['commit', '-qm', 'isci ' + process.argv[2]]);
`);
  return yol;
}

// Senaryo 1 + 4: mdk-isci ile worktree'de geçen story → "birleşti" olayı [x] commit'inde; worktree commit'inde olay yok;
// Epic'in son story'si birleştiği için panodaki maddesi "bitti" olur.
{
  const T = gecici('isci-motor-'), R = join(T, 'proje');
  const PANO = [{ id: 3, baslik: 'Madde', not: '', durum: 'bekliyor', epic: 9, ts: '2026-01-01T00:00:00.000Z' }];
  depo({
    'PLAN.md': 'Yürütücü: opencode\nModeller: m1\n\n## Epic 9 — İşçi\n- Durum: gelistirme\n\n- [ ] 7. Yedi\n  - Kapı: `node -e "process.exit(0)"`\n',
    'yapilacaklar.json': JSON.stringify(PANO, null, 2),
  }, { R });
  commit(R, 'c0');
  const kilit = join(T, 'kilit'); mkdirSync(kilit, { recursive: true });
  const r = kos(ISCI, ['7'], { cwd: R, env: { MDK_ADIM_BETIGI: sahteBetik(T), MDK_KILIT: kilit } });
  assert.equal(r.kod, 0, 'Senaryo 1: işçi çıkış 0\n' + r.cikti);
  assert.equal(storyOlay(R, 'story_birlesti', 7).length, 1, 'Senaryo 1: story_birlesti olayı yazılmalı');
  assert.ok(dosyalar(R, 'HEAD').includes('.mdk/olaylar.jsonl'), 'Senaryo 1: olay birleştirme ([x]) commit\'inde olmalı: ' + konu(R));
  const isciCommit = git(R, 'log', '--format=%H', '--grep', '^isci 7$').stdout.trim();
  assert.ok(isciCommit, 'Senaryo 1: işçinin kendi commit\'i ana dalda olmalı');
  assert.ok(!dosyalar(R, isciCommit).includes('.mdk/olaylar.jsonl'), 'Senaryo 1: worktree commit\'inde olay yazılmamalı');
  assert.match(oku(join(R, 'PLAN.md')), /^- \[x\] 7\. Yedi$/m, 'Senaryo 1: [x] işaretli');
  assert.equal(kayit(durum(R).storyler, 7)?.durum, 'birlesti', 'Senaryo 1: indirgenmiş durumda story birleşti');
  // Senaryo 4: Epic'in son story'si birleşti → pano maddesi bitti
  const pano = JSON.parse(oku(join(R, 'yapilacaklar.json')));
  assert.equal(pano.find((m) => m.id === 3)?.durum, 'bitti', 'Senaryo 4: Epic bitince pano maddesi "bitti" olmalı');
  assert.equal(kayit(durum(R).epicler, 9)?.durum, 'tamamlandi', 'Senaryo 4: Epic tamamlandi');
  assert.ok(temiz(R), 'Senaryo 1: ağaç temiz');
}

// Senaryo 2: mdk-paralel ile iki story geçer → her biri için story_birlesti; ağaç temiz.
{
  const T = gecici('paralel-motor-'), R = join(T, 'proje');
  stub(T, "for (const m of ISTEM.matchAll(/YAZ:([^ `\\n]+)/g)) { const [f, i] = m[1].split('='); yaz(f, i + '\\n'); }");
  depo({ 'PLAN.md': `Yürütücü: opencode\nModeller: m/a, m/b\n\n## Epic 9 — Paralel\n- Durum: gelistirme\n\n- [ ] 1. Bir\n  - Ne: YAZ:a.txt=A\n  - Kapı: \`${VAR('a.txt')}\`\n\n- [ ] 2. İki\n  - Ne: YAZ:b.txt=B\n  - Kapı: \`${VAR('b.txt')}\`\n` }, { R, dal: 'main' });
  commit(R);
  const r = kos(PARALEL, ['1', '2'], { cwd: R, env: { STUB_DIR: T, MDK_OPENCODE: join(T, 'opencode.mjs'), MDK_KILIT: join(T, 'kilit'), MDK_KILIT_BEKLE: '1', MDK_ONKONTROL_YOK: '1', POLL: '1', DENEME: '1', SURE: '30', MDK_HAKEM: '0' } });
  assert.equal(r.kod, 0, 'Senaryo 2: paralel çıkış 0\n' + r.cikti);
  for (const no of [1, 2]) {
    assert.equal(storyOlay(R, 'story_birlesti', no).length, 1, `Senaryo 2: story ${no} için story_birlesti yazılmalı`);
    assert.equal(kayit(durum(R).storyler, no)?.durum, 'birlesti', `Senaryo 2: story ${no} birleşti`);
  }
  assert.ok(temiz(R), 'Senaryo 2: ağaç temiz');
}

// Senaryo 3: mdk-geri-al bir story'yi geri sarar → story_geri_alindi; story bekliyor, Epic yeniden gelistirme.
{
  const T = gecici('geri-motor-'), R = join(T, 'repo');
  depo({ 'PLAN.md': '## Epic 9 — Geri\n- Durum: gelistirme\n\n- [ ] 1. İş\n  - Kapı: `node -e "0"`\n' }, { R });
  commit(R, 'c0');
  writeFileSync(join(R, 'cikti.txt'), 'merhaba\n');
  writeFileSync(join(R, 'PLAN.md'), '## Epic 9 — Geri\n- Durum: gelistirme\n\n- [x] 1. İş\n  - Kapı: `node -e "0"`\n');
  commit(R, 'adım 1: İş (m/a, deneme 1)');
  git(R, 'tag', 'mdk/adim-1', 'HEAD');
  const r = kos(GERI, ['1'], { cwd: R });
  assert.equal(r.kod, 0, 'Senaryo 3: geri-al çıkış 0\n' + r.cikti);
  assert.equal(storyOlay(R, 'story_geri_alindi', 1).length, 1, 'Senaryo 3: story_geri_alindi olayı yazılmalı');
  assert.equal(konu(R), 'adım 1 geri alındı', 'Senaryo 3: commit konusu korunmalı');
  assert.ok(dosyalar(R, 'HEAD').includes('.mdk/olaylar.jsonl'), 'Senaryo 3: olay geri alma commit\'inde olmalı');
  const d = durum(R);
  assert.equal(kayit(d.storyler, 1)?.durum, 'bekliyor', 'Senaryo 3: story yeniden bekliyor');
  assert.equal(kayit(d.epicler, 9)?.durum, 'gelistirme', 'Senaryo 3: Epic yeniden gelistirme');
  assert.match(oku(join(R, 'PLAN.md')), /^- \[ \] 1\. İş$/m, 'Senaryo 3: PLAN\'da story açık');
  assert.match(oku(join(R, 'PLAN.md')), /^- Durum: gelistirme$/m, 'Senaryo 3: PLAN Durum gelistirme');
  assert.ok(temiz(R), 'Senaryo 3: ağaç temiz');
}

console.log('isci-motor ok');
