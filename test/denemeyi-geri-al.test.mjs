import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import * as ortak from '../mdk-ortak.mjs';

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROL_YOLU = join(KOK, 'mdk-rol.mjs');
const ADIM_YOLU = join(KOK, 'mdk-adim.mjs');
const YURUTUCULER_YOLU = join(KOK, 'yurutuculer.json');

function gitKos(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error(`git ${args.join(' ')} başarısız (${r.status}): ${r.stderr || r.stdout}`);
  }
  return (r.stdout || '').trim();
}

function geciciDepoKur() {
  const depo = mkdtempSync(join(tmpdir(), 'mdk-geri-al-'));
  gitKos(depo, 'init', '-q');
  gitKos(depo, 'config', 'user.email', 'test@mdk.yerel');
  gitKos(depo, 'config', 'user.name', 'MDK Test');
  gitKos(depo, 'config', 'commit.gpgsign', 'false');
  writeFileSync(join(depo, '.gitignore'), '.mdk-log/\ndurum.json\nmetrikler.jsonl\nhakem.jsonl\n');
  writeFileSync(join(depo, 'izlenen.txt'), 'ilk icerik\n');
  writeFileSync(join(depo, 'sahnelenen.txt'), 'sahne ilk\n');
  gitKos(depo, 'add', '-A');
  gitKos(depo, 'commit', '-qm', 'ilk commit');
  return depo;
}

function sahteClaudeKur(klasor, govdeJs) {
  const jsYol = join(klasor, 'sahte-claude.mjs');
  writeFileSync(jsYol, `#!/usr/bin/env node\n${govdeJs}\n`, { mode: 0o755 });
  if (process.platform === 'win32') {
    const cmdYol = join(klasor, 'sahte-claude.cmd');
    writeFileSync(cmdYol, `@"${process.execPath}" "${jsYol}" %*\r\n`);
    return cmdYol;
  }
  return jsYol;
}

// Senaryo 4
test('HEAD cp ile aynıyken izlenen ve izlenmeyen değişiklikler temizlenir, günlük dosyaları korunur', () => {
  assert.equal(typeof ortak.denemeyiGeriAl, 'function', 'denemeyiGeriAl dışa aktarılmalı');
  const depo = geciciDepoKur();
  try {
    const cp = gitKos(depo, 'rev-parse', 'HEAD');

    writeFileSync(join(depo, 'izlenen.txt'), 'bozuk icerik\n');
    writeFileSync(join(depo, 'sahnelenen.txt'), 'sahne bozuk\n');
    gitKos(depo, 'add', 'sahnelenen.txt');
    writeFileSync(join(depo, 'yeni.txt'), 'silinmeli\n');
    mkdirSync(join(depo, '.mdk-log'), { recursive: true });
    writeFileSync(join(depo, '.mdk-log', 'x.log'), 'gunluk satiri\n');
    writeFileSync(join(depo, 'durum.json'), '{"durum":"test"}\n');
    writeFileSync(join(depo, 'metrikler.jsonl'), '{"adim":1}\n');
    writeFileSync(join(depo, 'hakem.jsonl'), '{"karar":"ok"}\n');

    const sonuc = ortak.denemeyiGeriAl(depo, cp);

    assert.equal(sonuc.ok, true);
    assert.equal(sonuc.cp, cp);
    assert.ok(!sonuc.uyari);
    assert.equal(gitKos(depo, 'rev-parse', 'HEAD'), cp);
    assert.equal(readFileSync(join(depo, 'izlenen.txt'), 'utf8'), 'ilk icerik\n');
    assert.equal(readFileSync(join(depo, 'sahnelenen.txt'), 'utf8'), 'sahne ilk\n');
    assert.equal(existsSync(join(depo, 'yeni.txt')), false);
    assert.equal(existsSync(join(depo, '.mdk-log', 'x.log')), true);
    assert.equal(existsSync(join(depo, 'durum.json')), true);
    assert.equal(existsSync(join(depo, 'metrikler.jsonl')), true);
    assert.equal(existsSync(join(depo, 'hakem.jsonl')), true);
  } finally {
    rmSync(depo, { recursive: true, force: true });
  }
});

// Senaryo 1
test('ana kopyada başarısız deneme yalnız kendi değişikliklerini geri alır ve eski sert sıfırlama kalmaz', () => {
  const depo = geciciDepoKur();
  const aracDizin = mkdtempSync(join(tmpdir(), 'mdk-sahte-arac-'));
  try {
    writeFileSync(
      join(depo, 'PLAN.md'),
      [
        '# Deneme Planı',
        '',
        '## 1. Test',
        '- [ ] 1. Başarısız olacak adım',
        '  - Kapı: `node -e "process.exit(1)"`',
        '',
      ].join('\n'),
    );
    gitKos(depo, 'add', 'PLAN.md');
    gitKos(depo, 'commit', '-qm', 'plan eklendi');

    const sahteClaude = sahteClaudeKur(
      aracDizin,
      `
      import { writeFileSync } from 'node:fs';
      import { spawnSync } from 'node:child_process';
      writeFileSync('korunacak.txt', 'baska commit\\n');
      spawnSync('git', ['add', 'korunacak.txt'], { stdio: 'inherit' });
      spawnSync('git', ['commit', '-qm', 'baska oturum commiti'], { stdio: 'inherit' });
      writeFileSync('izlenen.txt', 'deneme kirletti\\n');
      writeFileSync('deneme-artigi.txt', 'gecici\\n');
      console.log('{"type":"result"}');
      `,
    );

    const kosu = spawnSync(process.execPath, [ROL_YOLU, 'kodcu', '1'], {
      cwd: depo,
      encoding: 'utf8',
      env: {
        ...process.env,
        MDK_ANA_KOPYA: '1',
        MDK_ANA: 'claude',
        MDK_CLAUDE: sahteClaude,
        MDK_YURUTUCULER: YURUTUCULER_YOLU,
      },
    });

    assert.equal(kosu.status, 1, `beklenmeyen çıkış (${kosu.status}): ${kosu.stdout || ''} ${kosu.stderr || ''}`);
    assert.equal(readFileSync(join(depo, 'izlenen.txt'), 'utf8'), 'ilk icerik\n');
    assert.equal(existsSync(join(depo, 'deneme-artigi.txt')), false);
    assert.equal(existsSync(join(depo, 'korunacak.txt')), true);
    assert.equal(readFileSync(join(depo, 'korunacak.txt'), 'utf8'), 'baska commit\n');

    const rolKaynak = readFileSync(ROL_YOLU, 'utf8');
    const adimKaynak = readFileSync(ADIM_YOLU, 'utf8');
    assert.equal(rolKaynak.includes("'reset', '-q', '--hard', CP"), false, 'mdk-rol.mjs eski reset CP çağrısını içermemeli');
    assert.equal(adimKaynak.includes("'reset', '-q', '--hard', CP"), false, 'mdk-adim.mjs eski reset CP çağrısını içermemeli');
  } finally {
    rmSync(depo, { recursive: true, force: true });
    rmSync(aracDizin, { recursive: true, force: true });
  }
});

// Senaryo 2
test('cp alındıktan sonra başka commit geldiyse o commit korunur, yeni HEAD ve uyarı döner', () => {
  assert.equal(typeof ortak.denemeyiGeriAl, 'function', 'denemeyiGeriAl dışa aktarılmalı');
  const depo = geciciDepoKur();
  try {
    const cp = gitKos(depo, 'rev-parse', 'HEAD');

    writeFileSync(join(depo, 'baska.txt'), 'baska oturum verisi\n');
    gitKos(depo, 'add', 'baska.txt');
    gitKos(depo, 'commit', '-qm', 'baska oturum commiti');
    const yeniHead = gitKos(depo, 'rev-parse', 'HEAD');

    writeFileSync(join(depo, 'izlenen.txt'), 'deneme bozdu\n');
    writeFileSync(join(depo, 'gecici.txt'), 'silinecek\n');
    mkdirSync(join(depo, '.mdk-log'), { recursive: true });
    writeFileSync(join(depo, '.mdk-log', 'x.log'), 'korunacak log\n');

    const sonuc = ortak.denemeyiGeriAl(depo, cp);

    assert.equal(sonuc.ok, true);
    assert.equal(sonuc.cp, yeniHead);
    assert.equal(gitKos(depo, 'rev-parse', 'HEAD'), yeniHead);
    assert.equal(existsSync(join(depo, 'baska.txt')), true);
    assert.equal(readFileSync(join(depo, 'baska.txt'), 'utf8'), 'baska oturum verisi\n');
    assert.equal(readFileSync(join(depo, 'izlenen.txt'), 'utf8'), 'ilk icerik\n');
    assert.equal(existsSync(join(depo, 'gecici.txt')), false);
    assert.equal(existsSync(join(depo, '.mdk-log', 'x.log')), true);
    assert.equal(typeof sonuc.uyari, 'string');
    assert.ok(sonuc.uyari.trim().length > 0);
    assert.match(sonuc.uyari, /koşu sırasında ana dala 1 commit geldi; onlara dokunulmadı/);
  } finally {
    rmSync(depo, { recursive: true, force: true });
  }
});

// Senaryo 2
test('birden fazla ara commit geldiğinde izlenen dosya yeni HEAD hâline döner ve uyarı commit sayısını içerir', () => {
  assert.equal(typeof ortak.denemeyiGeriAl, 'function', 'denemeyiGeriAl dışa aktarılmalı');
  const depo = geciciDepoKur();
  try {
    const cp = gitKos(depo, 'rev-parse', 'HEAD');

    writeFileSync(join(depo, 'baska1.txt'), 'birinci\n');
    gitKos(depo, 'add', 'baska1.txt');
    gitKos(depo, 'commit', '-qm', 'ara commit 1');

    writeFileSync(join(depo, 'izlenen.txt'), 'ara commit guncelledi\n');
    gitKos(depo, 'add', 'izlenen.txt');
    gitKos(depo, 'commit', '-qm', 'ara commit 2');
    const sonHead = gitKos(depo, 'rev-parse', 'HEAD');

    writeFileSync(join(depo, 'izlenen.txt'), 'basarisiz deneme kirletti\n');

    const sonuc = ortak.denemeyiGeriAl(depo, cp);

    assert.equal(sonuc.ok, true);
    assert.equal(sonuc.cp, sonHead);
    assert.equal(readFileSync(join(depo, 'izlenen.txt'), 'utf8'), 'ara commit guncelledi\n');
    assert.match(sonuc.uyari, /koşu sırasında ana dala 2 commit geldi; onlara dokunulmadı/);
  } finally {
    rmSync(depo, { recursive: true, force: true });
  }
});

// Senaryo 3
test('cp HEAD atası değilse denemeyiGeriAl ok false döner ve kirli çalışma ağacına dokunmaz', () => {
  assert.equal(typeof ortak.denemeyiGeriAl, 'function', 'denemeyiGeriAl dışa aktarılmalı');
  const depo = geciciDepoKur();
  try {
    const kokCommit = gitKos(depo, 'rev-parse', 'HEAD');

    writeFileSync(join(depo, 'cp-dosya.txt'), 'cp dali\n');
    gitKos(depo, 'add', 'cp-dosya.txt');
    gitKos(depo, 'commit', '-qm', 'cp commiti');
    const cp = gitKos(depo, 'rev-parse', 'HEAD');

    gitKos(depo, 'checkout', '-q', '-B', 'ayrilan-dal', kokCommit);
    writeFileSync(join(depo, 'ayri.txt'), 'ayri dal\n');
    gitKos(depo, 'add', 'ayri.txt');
    gitKos(depo, 'commit', '-qm', 'ayrilan dal commiti');
    const ayriHead = gitKos(depo, 'rev-parse', 'HEAD');

    writeFileSync(join(depo, 'izlenen.txt'), 'kirli kalmali\n');
    writeFileSync(join(depo, 'silinmemeli.txt'), 'dokunulmamali\n');

    const sonuc = ortak.denemeyiGeriAl(depo, cp);

    assert.equal(sonuc.ok, false);
    assert.equal(gitKos(depo, 'rev-parse', 'HEAD'), ayriHead);
    assert.equal(readFileSync(join(depo, 'izlenen.txt'), 'utf8'), 'kirli kalmali\n');
    assert.equal(existsSync(join(depo, 'silinmemeli.txt')), true);
  } finally {
    rmSync(depo, { recursive: true, force: true });
  }
});

// Senaryo 3
test('geçmiş beklenmedik biçimde değiştiyse koşturucu hiçbir şeyi silmeden çıkış 4 ile durur', () => {
  const depo = geciciDepoKur();
  const aracDizin = mkdtempSync(join(tmpdir(), 'mdk-sahte-arac-'));
  try {
    writeFileSync(
      join(depo, 'PLAN.md'),
      [
        '# Deneme Planı',
        '',
        '## 1. Test',
        '- [ ] 1. Geçmiş değişen adım',
        '  - Kapı: `node -e "process.exit(1)"`',
        '',
      ].join('\n'),
    );
    gitKos(depo, 'add', 'PLAN.md');
    gitKos(depo, 'commit', '-qm', 'plan eklendi');
    const tabanCommit = gitKos(depo, 'rev-parse', 'HEAD');

    writeFileSync(join(depo, 'ust.txt'), 'cp noktasi\n');
    gitKos(depo, 'add', 'ust.txt');
    gitKos(depo, 'commit', '-qm', 'cp commiti');

    const sahteClaude = sahteClaudeKur(
      aracDizin,
      `
      import { writeFileSync } from 'node:fs';
      import { spawnSync } from 'node:child_process';
      spawnSync('git', ['checkout', '-q', '-B', 'baska-gecmis', '${tabanCommit}'], { stdio: 'inherit' });
      writeFileSync('izlenen.txt', 'hicbir sey silinmemeli\\n');
      writeFileSync('kalmali.txt', 'yerinde kalmali\\n');
      console.log('{"type":"result"}');
      `,
    );

    const kosu = spawnSync(process.execPath, [ROL_YOLU, 'kodcu', '1'], {
      cwd: depo,
      encoding: 'utf8',
      env: {
        ...process.env,
        MDK_ANA_KOPYA: '1',
        MDK_ANA: 'claude',
        MDK_CLAUDE: sahteClaude,
        MDK_YURUTUCULER: YURUTUCULER_YOLU,
      },
    });

    const cikti = `${kosu.stdout || ''}\n${kosu.stderr || ''}`;
    assert.equal(kosu.status, 4);
    assert.match(cikti, /geçmiş beklenmedik biçimde değişti; geri alma yapılmadı/);
    assert.equal(gitKos(depo, 'rev-parse', 'HEAD'), tabanCommit);
    assert.equal(readFileSync(join(depo, 'izlenen.txt'), 'utf8'), 'hicbir sey silinmemeli\n');
    assert.equal(existsSync(join(depo, 'kalmali.txt')), true);
  } finally {
    rmSync(depo, { recursive: true, force: true });
    rmSync(aracDizin, { recursive: true, force: true });
  }
});
