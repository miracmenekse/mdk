// Kapı: PLAN adım 332 — ana kopyada koşu yok: doğrudan çağrılan koşturucu da worktree'ye geçer.
// Ana kopyada (git-dir = ortak git-dir) `mdk-adim.mjs N` ya da `mdk-rol.mjs kodcu N`, MDK_PLAN_DOKUNMA ve
// MDK_ANA_KOPYA=1 yoksa `mdk-isci.mjs`'e devreder (rol için MDK_ISCI_ROL=kodcu) ve onun çıkış koduyla çıkar.
// Test yardımcısı (temizEnv) eski testler için MDK_ANA_KOPYA=1 verir; bu kapı onu boşaltır.
import assert from 'node:assert/strict';
import { KOK, commit, depo, existsSync, gecici, git, join, kos, oku, stub, writeFileSync } from './yardim.mjs';

const ADIM = join(KOK, 'mdk-adim.mjs');
const ROL = join(KOK, 'mdk-rol.mjs');
const VAR = (f) => `node -e "process.exit(require('fs').existsSync('${f}')?0:1)"`;
const PLAN = `Yürütücü: opencode\nModeller: m/a\n\n## Epic 9 — Ana kopya\n- Durum: gelistirme\n\n- [ ] 1. Bir\n  - Ne: YAZ:a.txt=A\n  - Kapı: \`${VAR('a.txt')}\`\n`;

function kur() {
  const T = gecici('ana-kopya-'), R = join(T, 'proje');
  stub(T, "for (const m of ISTEM.matchAll(/YAZ:([^ `\\n]+)/g)) { const [f, i] = m[1].split('='); yaz(f, i + '\\n'); }");
  depo({ 'PLAN.md': PLAN, 'notlar.md': 'ilk\n' }, { R, dal: 'main' });
  commit(R, 'c0');
  const env = { STUB_DIR: T, MDK_OPENCODE: join(T, 'opencode.mjs'), MDK_KILIT: join(T, 'kilit'), MDK_KILIT_BEKLE: '1', MDK_ONKONTROL_YOK: '1', POLL: '1', DENEME: '1', SURE: '30', MDK_HAKEM: '0' };
  return { T, R, env };
}
const konular = (R) => git(R, 'log', '--format=%s').stdout;

// Senaryo 1: ana kopyada mdk-adim → işçi yoluyla worktree'de koşar; ana kopyadaki commit edilmemiş iş bayt bayt aynı kalır.
{
  const P = kur();
  writeFileSync(join(P.R, 'kullanici.txt'), 'yarım iş\n');
  writeFileSync(join(P.R, 'notlar.md'), 'ilk\nkullanıcının değişikliği\n');
  const r = kos(ADIM, ['1'], { cwd: P.R, env: { ...P.env, MDK_ANA_KOPYA: '' } });
  assert.equal(r.kod, 0, 'Senaryo 1: çıkış 0\n' + r.cikti);
  assert.ok(existsSync(join(P.R, '.mdk-log', 'isci-1.log')), 'Senaryo 1: story mdk-isci ile koşmalı (isci-1.log)');
  assert.equal(oku(join(P.R, 'a.txt')), 'A\n', 'Senaryo 1: story ana dala alınmalı');
  assert.match(oku(join(P.R, 'PLAN.md')), /^- \[x\] 1\./m, 'Senaryo 1: [x]');
  assert.match(konular(P.R), /adım 1: \[x\] işaretlendi/, 'Senaryo 1: işçinin birleştirme commit\'i olmalı');
  assert.equal(oku(join(P.R, 'kullanici.txt')), 'yarım iş\n', 'Senaryo 1: izlenmeyen kullanıcı dosyası değişmemeli');
  assert.equal(oku(join(P.R, 'notlar.md')), 'ilk\nkullanıcının değişikliği\n', 'Senaryo 1: commit edilmemiş değişiklik değişmemeli');
  assert.equal(git(P.R, 'worktree', 'list').stdout.trim().split('\n').length, 1, 'Senaryo 1: worktree kalmamalı');
}

// Senaryo 1 (rol): ana kopyada mdk-rol kodcu → işçi yoluyla.
{
  const P = kur();
  const yur = join(P.T, 'yur.json');
  writeFileSync(yur, JSON.stringify({ varsayilan: 'cc', liste: [{ ad: 'cc', baslik: 'Test', planlayici: ['claude', '-p', '{istem}'], roller: { kodcu: 'claude/ucuz' } }] }));
  const claude = join(P.T, 'claude.mjs');
  writeFileSync(claude, "import fs from 'node:fs'; fs.writeFileSync('a.txt', 'A\\n');\n");
  const r = kos(ROL, ['kodcu', '1'], { cwd: P.R, env: { ...P.env, MDK_CLAUDE: claude, MDK_YURUTUCULER: yur, ILK: '30', SURE: '60', MDK_ANA_KOPYA: '' } });
  assert.equal(r.kod, 0, 'Senaryo 1 (rol): çıkış 0\n' + r.cikti);
  assert.ok(existsSync(join(P.R, '.mdk-log', 'isci-1.log')), 'Senaryo 1 (rol): mdk-isci ile koşmalı');
  assert.equal(oku(join(P.R, 'a.txt')), 'A\n', 'Senaryo 1 (rol): story ana dala alınmalı');
  assert.match(konular(P.R), /adım 1: .*rol kodcu/, 'Senaryo 1 (rol): rol commit\'i ana dalda');
}

// Senaryo 2: worktree içinden çağrı (MDK_PLAN_DOKUNMA=1) → yönlendirme yok, yerinde koşar.
{
  const P = kur();
  const r = kos(ADIM, ['1'], { cwd: P.R, env: { ...P.env, MDK_ANA_KOPYA: '', MDK_PLAN_DOKUNMA: '1' } });
  assert.equal(r.kod, 0, 'Senaryo 2: çıkış 0\n' + r.cikti);
  assert.ok(!existsSync(join(P.R, '.mdk-log', 'isci-1.log')), 'Senaryo 2: işçiye yönlendirilmemeli');
  assert.match(git(P.R, 'log', '-1', '--format=%s').stdout, /^adım 1: Bir \(m\/a, deneme 1\)/, 'Senaryo 2: yerinde commit');
}

// Senaryo 3: MDK_ANA_KOPYA=1 → eski davranış (ana kopyada koşar).
{
  const P = kur();
  const r = kos(ADIM, ['1'], { cwd: P.R, env: { ...P.env, MDK_ANA_KOPYA: '1' } });
  assert.equal(r.kod, 0, 'Senaryo 3: çıkış 0\n' + r.cikti);
  assert.ok(!existsSync(join(P.R, '.mdk-log', 'isci-1.log')), 'Senaryo 3: işçiye yönlendirilmemeli');
  assert.match(git(P.R, 'log', '-1', '--format=%s').stdout, /^adım 1: Bir \(m\/a, deneme 1\)/, 'Senaryo 3: ana kopyada story commit\'i');
  assert.match(oku(join(P.R, 'PLAN.md')), /^- \[x\] 1\./m, 'Senaryo 3: [x]');
}

console.log('ana-kopya-kosu-yok ok');
