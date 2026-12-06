// mdk-isci.test.mjs: İşçi (adım 288) kapı testi.
// Story ana kopyadan ayrı worktree'de koşar; geçince ana dala alınır ve PLAN'da [x] işaretlenir;
// ana kopyada kirli iş varsa ona dokunulmaz, story "birleştirmeye hazır" bekler ve tek komutla alınır;
// aynı anda iki birleştirme olmaz.
import { spawn } from 'node:child_process';
import { readdirSync, rmSync, statSync } from 'node:fs';
import {
  KOK, commit, denetci, depo, existsSync, gecici, git, join, kos, mkdirSync, oku,
  readFileSync, temizEnv, uyu, writeFileSync,
} from './yardim.mjs';
import * as ortak from '../mdk-ortak.mjs';

const ISCI = join(KOK, 'mdk-isci.mjs');
const { vaka, kontrol, bitir } = denetci('mdk-isci.test');

const PLAN = 'Yürütücü: opencode\nModeller: m1\n\n## K\n- [ ] 7. Yedi\n  - Kapı: `node -e "process.exit(0)"`\n';

// sahte adım betiği: worktree cwd'sini KAYIT'a, bitişini HAZIR'a yazar; yeni.txt'i commit eder, SAHTE_KOD ile çıkar
function sahteBetik(T) {
  const yol = join(T, 'sahte-adim.mjs');
  writeFileSync(yol, `import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const no = process.argv[2];
if (process.env.KAYIT) writeFileSync(process.env.KAYIT, process.cwd());
writeFileSync('yeni.txt', 'yeni\\n');
spawnSync('git', ['add', '-A']);
spawnSync('git', ['commit', '-qm', 'isci ' + no]);
if (process.env.HAZIR) writeFileSync(process.env.HAZIR, 'bitti\\n');
process.exit(Number(process.env.SAHTE_KOD || 0));
`);
  return yol;
}

function kur() {
  const T = gecici('isci-t-');
  const R = join(T, 'proje');
  depo({ 'PLAN.md': PLAN }, { R });
  const cp = commit(R, 'c0');
  const kilit = join(T, 'kilit');
  mkdirSync(kilit, { recursive: true });
  return { T, R, cp, kilit, betik: sahteBetik(T) };
}

const isci = (O, args, env = {}) =>
  kos(ISCI, args, { cwd: O.R, env: { MDK_ADIM_BETIGI: O.betik, MDK_KILIT: O.kilit, ...env } });

const head = (R) => git(R, 'rev-parse', 'HEAD').stdout.trim();
const yeniVar = (R) => existsSync(join(R, 'yeni.txt'));

// ana kopyadaki kullanıcı dosyalarının bayt bayt fotoğrafı (çalışma zamanı çıktıları hariç)
function anlik(R) {
  const out = {};
  const atla = new Set(['.git', '.mdk-log', 'node_modules', 'metrikler.jsonl', 'durum.json']);
  const gez = (alt) => {
    for (const ad of readdirSync(join(R, alt)).sort()) {
      if (!alt && atla.has(ad)) continue;
      const rel = alt ? `${alt}/${ad}` : ad;
      const tam = join(R, rel);
      if (statSync(tam).isDirectory()) gez(rel);
      else out[rel] = readFileSync(tam).toString('base64');
    }
  };
  gez('');
  return out;
}
const ayni = (a, b) => {
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
};

// Senaryo 1: bir story ana kopyadan ayrı bir çalışma kopyasında geliştirilir.
vaka('senaryo 1 ayri worktree');
{
  const O = kur();
  const kayit = join(O.T, 'kayit.txt');
  const son = isci(O, ['7'], { KAYIT: kayit, SAHTE_KOD: '2' });
  kontrol(son.kod === 2, `çıkış 2 olmalı (alınan: ${son.kod})`, son.cikti);
  kontrol(oku(kayit).trim().endsWith(join('.mdk-log', 'wt', 'isci-7')), `betik ayrı worktree'de koşmalı (cwd: ${oku(kayit).trim()})`);
  kontrol(oku(kayit).trim() !== O.R, 'betik ana kopyada koşmamalı');
  kontrol(head(O.R) === O.cp, 'ana dal HEAD değişmemeli');
  kontrol(!yeniVar(O.R), 'ana dala yeni.txt gelmemeli');
  kontrol(!existsSync(join(O.R, '.mdk-log', 'wt', 'isci-7')), 'worktree silinmeli');
  kontrol(git(O.R, 'rev-parse', '-q', '--verify', 'mdk/7').status === 0, 'mdk/7 dalı kalmalı');
}

// Senaryo 2: geçince ana dala alınır ve planda bitti işaretlenir.
vaka('senaryo 2 birlesti ve isaretlendi');
{
  const O = kur();
  const son = isci(O, ['7']);
  kontrol(son.kod === 0, `çıkış 0 olmalı (alınan: ${son.kod})`, son.cikti);
  kontrol(oku(join(O.R, 'yeni.txt')) === 'yeni\n', 'yeni.txt ana dalda olmalı');
  kontrol(/^- \[x\] 7\./m.test(oku(join(O.R, 'PLAN.md'))), 'PLAN.md - [x] 7. olmalı');
  kontrol(!existsSync(join(O.R, '.mdk-log', 'wt', 'isci-7')), 'worktree silinmeli');
}

// Senaryo 3: ana kopyada commit edilmemiş iş varsa ona dokunulmaz; story hazır bekler, sonra tek komutla alınır.
vaka('senaryo 3 kirli dosya bekler ve birlestir alir');
{
  const O = kur();
  writeFileSync(join(O.R, 'yeni.txt'), 'kirli\n');
  const once = anlik(O.R);
  const son = isci(O, ['7']);
  kontrol(son.kod === 10, `çıkış 10 olmalı (alınan: ${son.kod})`, son.cikti);
  kontrol(ayni(once, anlik(O.R)), 'ana kopyadaki dosyalar bayt bayt aynı kalmalı');
  kontrol(git(O.R, 'rev-parse', '-q', '--verify', 'mdk/7').status === 0, 'mdk/7 dalı olmalı');
  let bekleyen = [];
  try { bekleyen = JSON.parse(oku(join(O.R, '.mdk-log', 'birlesim-bekliyor.json'))); } catch {}
  kontrol(Array.isArray(bekleyen) && bekleyen.some((r) => Number(r.no) === 7), 'birleşim bekleyenler 7 içermeli');
  rmSync(join(O.R, 'yeni.txt'), { force: true });
  const son2 = isci(O, ['birlestir']);
  kontrol(son2.kod === 0, `birlestir çıkış 0 olmalı (alınan: ${son2.kod})`, son2.cikti);
  kontrol(oku(join(O.R, 'yeni.txt')) === 'yeni\n', 'birlestir sonrası yeni.txt ana dalda olmalı');
}

vaka('senaryo 3 ilgisiz kirli dosya korunur');
{
  const O = kur();
  writeFileSync(join(O.R, 'not.txt'), 'dokunma\n');
  const son = isci(O, ['7']);
  kontrol(son.kod === 0, `çıkış 0 olmalı (alınan: ${son.kod})`, son.cikti);
  kontrol(oku(join(O.R, 'not.txt')) === 'dokunma\n', 'ilgisiz kirli dosya değişmemeli');
  kontrol(oku(join(O.R, 'yeni.txt')) === 'yeni\n', 'story ana dala alınmalı');
}

// Senaryo 4: aynı anda iki birleştirme olmaz (birlestir kilidi tutulurken ana dal değişmez).
vaka('senaryo 4 ayni anda iki birlesme olmaz');
{
  const O = kur();
  const k = ortak.kilitAl(O.kilit, 'birlestir');
  kontrol(k !== null && existsSync(join(O.kilit, 'birlestir.kilit')), 'test kilidi alınmalı');
  const hazir = join(O.T, 'hazir.txt');
  const cocuk = spawn(process.execPath, [ISCI, '7'], {
    cwd: O.R,
    env: temizEnv({ MDK_ADIM_BETIGI: O.betik, MDK_KILIT: O.kilit, HAZIR: hazir }),
    stdio: 'ignore',
  });
  const bitti = new Promise((coz) => cocuk.on('exit', (kod) => coz(kod)));
  try {
    const bitis = Date.now() + 20000;
    while (!existsSync(hazir) && cocuk.exitCode === null && Date.now() < bitis) await uyu(50);
    kontrol(existsSync(hazir), 'sahte betik ayrı worktree\'de koşmalı');
    await uyu(2000);
    kontrol(head(O.R) === O.cp, 'kilit tutulurken ana dal HEAD değişmemeli');
    kontrol(!yeniVar(O.R), 'kilit tutulurken ana dala yeni.txt gelmemeli');
    kontrol(oku(join(O.kilit, 'birlestir.kilit')).trim() === String(process.pid), 'kilit testte kalmalı');
  } finally {
    try { cocuk.kill('SIGKILL'); } catch {}
    await bitti;
    ortak.kilitBirak(k);
  }
}

bitir();
