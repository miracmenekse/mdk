// Kapı: story 243 — rapor komutu `node mdk-maliyet.mjs [--epic N] [--ay YYYY-AA] [--json]`
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { KOK, depo, gecici, join, kos, writeFileSync } from './yardim.mjs';

const T = gecici('mdk-maliyet-rapor-'), R = join(T, 'proje'), CP = join(T, 'claude');
const PLAN = ['Yürütücü: opencode', '', '## Epic 1 — Bir', '- [x] 1. İlk iş', '  - Kapı: `node -e 1`', '- [x] 2. İkinci iş', '  - Kapı: `node -e 1`', '',
  '## Epic 2 — İki', '- [ ] 3. Üçüncü iş', '  - Kapı: `node -e 1`', ''].join('\n');
const FIYAT = { abonelikler: [{ ad: 'Claude Pro', ucret: 20, paraBirimi: 'USD', yenilemeGunu: 1, kotaBirimi: null, kota: null, kaynak: 'test', kapsar: ['claude/'] }], claude: {}, api: {} };
depo({ 'PLAN.md': PLAN, 'fiyat.json': JSON.stringify(FIYAT) }, { R });
const g = (tarih, m) => spawnSync('git', ['commit', '-q', '--allow-empty', '-m', m], { cwd: R, env: { ...process.env, GIT_AUTHOR_DATE: tarih, GIT_COMMITTER_DATE: tarih } });
spawnSync('git', ['add', '-A'], { cwd: R });
g('2026-12-02T09:00:00', 'epic 1: ac');
g('2026-12-02T10:00:00', 'epic 1: gelistir');
g('2026-12-03T12:00:00', 'adım 1: İlk iş (claude/haiku, rol kodcu)');
g('2026-12-04T12:00:00', 'adım 2: İkinci iş (opencode-go/m1)');

// saniye ve milisaniye karışık zaman damgaları (yerel saat)
const ms = (y, a, gun, s) => new Date(y, a - 1, gun, s).getTime();
const kayitlar = [
  { ts: Math.floor(ms(2026, 12, 3, 11) / 1000), adim: 1, yurutucu: 'opencode', model: 'opencode-go/m1', deneme: 1, gecti: false, token: 300, maliyet: 0 },
  { ts: ms(2026, 12, 3, 11) + 60000, adim: 1, yurutucu: 'claude', model: 'claude/haiku', deneme: 1, gecti: true, token: 100, maliyet: 0, oturum: 'kodcu-1' },
  { ts: Math.floor(ms(2026, 12, 4, 11) / 1000), adim: 2, yurutucu: 'opencode', model: 'opencode-go/m1', deneme: 1, gecti: true, token: 500, maliyet: 0.02 },
  { ts: ms(2026, 12, 4, 11) + 1000, adim: 2, yurutucu: 'claude', model: 'claude/haiku', deneme: 1, gecti: false, token: null, maliyet: 0 },
  { ts: ms(2026, 12, 4, 11) + 2000, adim: 3, yurutucu: 'kodcu', model: 'haiku', deneme: 1, gecti: false, token: null, maliyet: 0 },
  { ts: ms(2026, 11, 20, 11), adim: 1, yurutucu: 'opencode', model: 'opencode-go/m1', deneme: 1, gecti: false, token: 7777, maliyet: 0 },
  { tur: 'inceleme', ts: ms(2026, 12, 4, 13), adim: 2, inceleme: 'uyumlu', not: null },
];
writeFileSync(join(R, 'metrikler.jsonl'), kayitlar.map((k) => JSON.stringify(k)).join('\n') + '\n');
const env = { CLAUDE_PROJECTS: CP, OPENCODE_DB: join(T, 'yok.db') };
const rapor = (...a) => kos(join(KOK, 'mdk-maliyet.mjs'), a, { cwd: realpathSync(R), env });
const json = (...a) => { const s = rapor(...a, '--json'); assert.equal(s.kod, 0, s.cikti); return JSON.parse(s.cikti); };

// Senaryo 1: bir ayın kayıtları → gün, Epic, story, yürütücü toplamları ve biten story başına ortalama
{
  const s = rapor('--ay', '2026-12');
  assert.equal(s.kod, 0, s.cikti);
  for (const b of ['ABONELİKLER', 'GÜN', 'EPIC', 'STORY', 'YÜRÜTÜCÜ / MODEL', 'ORTALAMA', 'BİLİNMEYEN']) assert.ok(s.cikti.includes(b), `${b} bölümü yok:\n${s.cikti}`);
  const j = json('--ay', '2026-12');
  assert.equal(j.epicler[1].token, 900, 'Kasım kaydı ve token\'sızlar dahil edilmez');
  assert.equal(j.storyler[1].token, 400);
  assert.equal(j.storyler[2].token, 500);
  assert.equal(j.storyler[1].epic, '1');
  assert.equal(j.yurutuculer['opencode opencode-go/m1'].token, 800);
  assert.equal(j.yurutuculer['claude claude/haiku'].token, 100);
  assert.equal(j.ortalama.story, 2, 'biten story sayısı (1 ve 2)');
  assert.equal(j.ortalama.token, 450);
}

// Senaryo 2: bir Epic numarası → yalnız o Epic'in story'leri ve planlama satırı
{
  const j = json('--ay', '2026-12', '--epic', '1');
  assert.deepEqual(Object.keys(j.storyler).sort(), ['1', '2']);
  assert.deepEqual(Object.keys(j.epicler), ['1']);
  assert.ok('planlama' in j.epicler[1], 'Epic satırında planlama');
  const j2 = json('--ay', '2026-12', '--epic', '2');
  assert.deepEqual(Object.keys(j2.storyler), ['3']);
}

// Senaryo 3: token'ı olmayan kayıtlar → sayılarıyla "bilinmeyen" satırında, sıfır sayılmaz
{
  const j = json('--ay', '2026-12');
  assert.equal(j.bilinmeyen.kayit, 2);
  assert.equal(j.storyler[3].token, null, 'yalnız token\'sız kaydı olan story sıfır değil boş');
  const s = rapor('--ay', '2026-12');
  const satir = s.cikti.split('\n').find((l) => l.includes('BİLİNMEYEN')) || '';
  const sonra = s.cikti.slice(s.cikti.indexOf('BİLİNMEYEN'));
  assert.match(sonra, /\b2\b/, `bilinmeyen kayıt sayısı görünür: ${satir}`);
}

// Senaryo 4: JSON isteği → aynı toplamlar ayrıştırılabilir JSON
{
  const j = json('--ay', '2026-12');
  for (const a of ['ay', 'epic', 'abonelikler', 'gun', 'epicler', 'storyler', 'yurutuculer', 'ortalama', 'bilinmeyen']) assert.ok(a in j, `${a} alanı`);
  assert.equal(j.ay, '2026-12');
}

// Senaryo 5: saniye ve milisaniye karışık zaman damgaları → kayıtlar doğru güne düşer
{
  const j = json('--ay', '2026-12');
  assert.equal(j.gun['2026-12-03'].token, 400);
  assert.equal(j.gun['2026-12-04'].token, 500);
  assert.ok(!('2026-11-20' in j.gun));
  const k = json('--ay', '2026-11');
  assert.equal(k.gun['2026-11-20'].token, 7777);
}

// Senaryo 6: ücreti bilinen abonelik → özette dönem, kullanılan token ve pay
{
  const j = json('--ay', '2026-12');
  const pro = j.abonelikler.find((a) => a.ad === 'Claude Pro');
  assert.ok(pro, JSON.stringify(j.abonelikler));
  assert.deepEqual(pro.donem, { bas: '2026-12-01', bit: '2026-12-31' });
  assert.equal(pro.token, 100);
  assert.equal(pro.pay, 20);
}
console.log('mdk-maliyet.test ok');
