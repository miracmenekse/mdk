// Kapı: PLAN adım 359 — koşu: tek story durdurma, kodu yama olarak saklama, iptal yolu.
// kosu.durdurNo([...]) yalnız seçilen calisanları öldürür; koşu kaydından dal/worktree okuyup
// epic/<epic>/iptal/<no>.patch yazar, uzlaştırır ve mdk/<no> dalını siler. Panel POST /api/epic-iptal
// koşan story yoksa 200 (Epic iptal), varsa 409 (değişmez) döner.
// Kullanım: node test/kosu-durdur-no.test.mjs
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { KOK, commit, depo, git, oku, uyu } from './yardim.mjs';
import { kosuYoneticisi } from '../uygulama/kosu.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { ilklendir, uygula } from '../mdk-motor.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';
import { kosuKaydiYaz } from '../mdk-uzlas.mjs';

process.env.MDK_INCELE_OTO = '0';

const bekle = (kosul, ms, ad) => new Promise((coz, red) => {
  const bas = Date.now();
  const t = setInterval(() => {
    try {
      if (kosul()) { clearInterval(t); coz(); }
      else if (Date.now() - bas > ms) { clearInterval(t); red(new Error(`zaman aşımı: ${ad}`)); }
    } catch (hata) {
      clearInterval(t);
      red(hata);
    }
  }, 15);
});

// Geçici git deposu: PLAN.md + ilk commit; ana dal adı main (yama karşılaştırması için).
const projeKur = (plan) => {
  const R = depo({ 'PLAN.md': plan }, { dal: 'main' });
  commit(R, 'ilk');
  return R;
};

const kayit = (m, no) => (Array.isArray(m) ? m.find((x) => x && (x.no === no || x.id === no)) : m?.[no]);

let olaySira = 0;
const olay = (tur, no, varlik = 'story', veri = {}) => ({
  tur, varlik, veri: { no, ...veri }, aktor: 'kod', anahtar: `test:${tur}:${no}:${++olaySira}`,
});

// Sahte işçi: gerçek süreç başlatmaz; kill() çağrılınca 'close' yayar. pid yüksek ve var olmayan bir sayıdır.
function sahteSpawnKur() {
  const cocuklar = new Map();
  const sahteSpawn = (_komut, args) => {
    const no = Number(args[args.length - 1]);
    const c = new EventEmitter();
    c.pid = 9_000_000 + no;
    c.kapandi = false;
    c.olduruldu = null;
    c.stdout = new EventEmitter();
    c.stderr = new EventEmitter();
    c.stdin = { end() {} };
    c.kill = (sinyal = 'SIGTERM') => {
      if (c.kapandi) return;
      c.olduruldu = sinyal;
      setImmediate(() => { if (!c.kapandi) { c.kapandi = true; c.emit('close', 0, null); } });
    };
    cocuklar.set(no, c);
    return c;
  };
  return { sahteSpawn, cocuklar };
}

// Senaryo 1: iki story birlikte koşarken durdurNo([355]) yalnız 355'in sürecini öldürür; 360 calisanlar'da kalır.
{
  const PLAN = `Yürütücü: opencode
Modeller: m/a,m/b

## Epic 35 — Durdurma
- Durum: gelistirme

- [ ] 355. Bir
  - Ne: src/a355.mjs
  - Kapı: \`node -e 0\`
- [ ] 360. İki
  - Ne: src/a360.mjs
  - Kapı: \`node -e 0\`
`;
  const R = projeKur(PLAN);
  const { sahteSpawn, cocuklar } = sahteSpawnKur();
  const y = kosuYoneticisi({ tavan: () => 2, kok: R, mdkKok: KOK, spawn: sahteSpawn });
  assert.equal(typeof y.durdurNo, 'function', 'Senaryo 1: kosu.durdurNo eklenmeli');

  y.kostur([355, 360]);
  await bekle(
    () => ['355', '360'].every((n) => y.durum().calisanlar.map(Number).includes(Number(n))),
    8000,
    'Senaryo 1: 355 ve 360 birlikte koşmalı',
  );
  assert.deepEqual(
    y.durum().calisanlar.map(Number).sort((a, b) => a - b),
    [355, 360],
    'Senaryo 1: kurulum: iki story de calisanlar içinde olmalı',
  );
  assert.equal(cocuklar.size, 2, 'Senaryo 1: kurulum: iki sahte işçi başlamalı');

  await y.durdurNo([355]);

  const d = y.durum();
  assert.ok(!d.calisanlar.map(Number).includes(355), "Senaryo 1: 355 calisanlar'dan çıkmalı");
  assert.ok(d.calisanlar.map(Number).includes(360), "Senaryo 1: 360 calisanlar'da kalmalı");
  assert.notEqual(cocuklar.get(355).olduruldu, null, 'Senaryo 1: yalnız 355 süreci öldürülmeli');
  assert.equal(cocuklar.get(360).olduruldu, null, 'Senaryo 1: 360 süreci öldürülmemeli');
  assert.equal(cocuklar.get(360).kapandi, false, 'Senaryo 1: 360 süreci kapanmamalı');
  await y.durdur();
}

// Senaryo 2: worktree'sinde commit'li değişiklik olan mdk/355 dalı durdurulur; yama yazılır, worktree ve dal silinir.
{
  const PLAN = `Yürütücü: opencode

## Epic 35 — Yama
- Durum: gelistirme

- [ ] 355. Yamalanan
  - Ne: src/a355.mjs
  - Kapı: \`node -e 0\`
`;
  const R = projeKur(PLAN);
  await ilklendir(R);
  commit(R, 'goc');

  const wt = join(R, '.mdk-log', 'wt', 'isci-355');
  mkdirSync(dirname(wt), { recursive: true });
  const ekle = git(R, 'worktree', 'add', '-q', '-b', 'mdk/355', wt, 'HEAD');
  assert.equal(ekle.status, 0, `Senaryo 2: kurulum: worktree açılmalı\n${ekle.stderr}`);
  writeFileSync(join(wt, 'yamalanan.txt'), 'eski\n');
  git(wt, 'add', '-A');
  const c = git(wt, 'commit', '-qm', '355 değişikliği');
  assert.equal(c.status, 0, `Senaryo 2: kurulum: dalda commit olmalı\n${c.stderr}`);
  const beklenen = git(R, 'diff', 'main...mdk/355').stdout;
  assert.ok(beklenen.trim().length > 0, 'Senaryo 2: kurulum: dalda yama olmalı');

  const { sahteSpawn, cocuklar } = sahteSpawnKur();
  const y = kosuYoneticisi({ tavan: () => 2, kok: R, mdkKok: KOK, spawn: sahteSpawn });
  assert.equal(typeof y.durdurNo, 'function', 'Senaryo 2: kosu.durdurNo eklenmeli');
  await uyu(40); // başlangıç uzlaştırması boş koşu kayıtlarıyla biter

  y.kostur([355]);
  await bekle(() => y.durum().calisanlar.map(Number).includes(355), 8000, 'Senaryo 2: 355 başlamalı');
  kosuKaydiYaz(R, 355, {
    asama: 'kosu',
    pid: cocuklar.get(355).pid,
    worktree: wt,
    dal: 'mdk/355',
    epic: 35,
  });

  await y.durdurNo([355]);

  const patchYolu = join(R, 'epic', '35', 'iptal', '355.patch');
  assert.ok(existsSync(patchYolu), 'Senaryo 2: epic/35/iptal/355.patch yazılmalı');
  assert.equal(
    oku(patchYolu).trim(),
    beklenen.trim(),
    'Senaryo 2: yama dosyası git diff main...mdk/355 çıktısı olmalı',
  );
  assert.ok(!existsSync(wt), 'Senaryo 2: worktree silinmeli');
  assert.notEqual(git(R, 'rev-parse', '--verify', 'mdk/355').status, 0, 'Senaryo 2: mdk/355 dalı silinmeli');
  assert.ok(!git(R, 'worktree', 'list').stdout.includes(wt), 'Senaryo 2: worktree listeden çıkmalı');
}

// Senaryo 3: koşan story'si olmayan Epic iptal edilir; POST /api/epic-iptal 200 döner ve Epic iptal olur.
{
  const PLAN = `Yürütücü: opencode

## Epic 40 — İptal
- Durum: gelistirme

- [ ] 401. Bekleyen
  - Ne: src/a401.mjs
  - Kapı: \`node -e 0\`
`;
  const R = projeKur(PLAN);
  const s = await baslat(R, 0);
  try {
    const yanit = await fetch(`http://127.0.0.1:${s.port}/api/epic-iptal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ epic: 40 }),
    });
    assert.equal(yanit.status, 200, `Senaryo 3: koşan story yokken 200 dönmeli (gelen: ${yanit.status})`);

    const d = indirge(olaylariOku(R).olaylar);
    assert.equal(kayit(d.epicler, 40)?.durum, 'iptal', 'Senaryo 3: Epic iptal durumuna geçmeli');
    assert.match(
      oku(join(R, 'PLAN.md')),
      /## Epic 40[^\n]*\n- Durum: iptal/,
      "Senaryo 3: PLAN'da `- Durum: iptal` yazmalı",
    );
  } finally {
    await s.kapat();
  }
}

// Senaryo 4: koşan story'si olan Epic iptal edilemez; POST /api/epic-iptal 409 döner ve Epic değişmez.
{
  const PLAN = `Yürütücü: opencode

## Epic 41 — Koşan
- Durum: gelistirme

- [ ] 410. Koşan
  - Ne: src/a410.mjs
  - Kapı: \`node -e 0\`
`;
  const R = projeKur(PLAN);
  await ilklendir(R);
  await uygula(R, olay('story_basladi', 410));
  commit(R, 'kosuyor');

  // Gerçek uyuyan süreç + koşu kaydı: panel koşan story'yi koşu kaydından da görebilir.
  const uyuyan = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { stdio: 'ignore' });
  kosuKaydiYaz(R, 410, {
    asama: 'kosu',
    pid: uyuyan.pid,
    worktree: join(R, '.mdk-log', 'wt', 'isci-410'),
    dal: 'mdk/410',
    epic: 41,
  });

  const s = await baslat(R, 0);
  try {
    const planOnce = oku(join(R, 'PLAN.md'));
    const olayOnce = oku(join(R, '.mdk', 'olaylar.jsonl'));
    const yanit = await fetch(`http://127.0.0.1:${s.port}/api/epic-iptal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ epic: 41 }),
    });
    assert.equal(yanit.status, 409, `Senaryo 4: koşan story varken 409 dönmeli (gelen: ${yanit.status})`);
    assert.equal(oku(join(R, 'PLAN.md')), planOnce, 'Senaryo 4: PLAN.md değişmemeli');
    assert.equal(oku(join(R, '.mdk', 'olaylar.jsonl')), olayOnce, 'Senaryo 4: olay günlüğü değişmemeli');
    assert.notEqual(
      kayit(indirge(olaylariOku(R).olaylar).epicler, 41)?.durum,
      'iptal',
      'Senaryo 4: Epic iptal olmamalı',
    );
  } finally {
    await s.kapat();
    try { uyuyan.kill('SIGKILL'); } catch {}
  }
}

console.log('kosu-durdur-no ok');
process.exit(0);
