// Kapı: story 260 — kota açılış zamanı (mdk-hata.mjs acilisZamani + mdk-adim.mjs durum.json "acilis")
import assert from 'node:assert/strict';
import { acilisZamani, yenilenme } from '../mdk-hata.mjs';
import { KOK, commit, depo, gecici, join, kos, oku, stub } from './yardim.mjs';

const yerel = (y, a, g, s, d = 0) => new Date(y, a, g, s, d, 0, 0);
const ms = (iso) => new Date(iso).getTime();

// Senaryo 1: kota iletisinde açılış saati → açılış zamanı (saat ileride → aynı gün)
{
  const simdi = yerel(2026, 11, 6, 10, 0);
  const iso = acilisZamani('limit hit, resets at 3pm', simdi);
  assert.equal(typeof iso, 'string', 'ISO metin döner');
  assert.equal(ms(iso), yerel(2026, 11, 6, 15, 0).getTime(), 'aynı gün 15:00');
  assert.equal(ms(acilisZamani('resets at 15:30', simdi)), yerel(2026, 11, 6, 15, 30).getTime());
}
// Senaryo 2: saat geçmişte → ertesi gün
{
  const simdi = yerel(2026, 11, 6, 16, 0);
  assert.equal(ms(acilisZamani('limit hit, resets at 3pm', simdi)), yerel(2026, 11, 7, 15, 0).getTime(), 'ertesi gün 15:00');
}
// Senaryo 1 (devam): süre biçimleri → şimdi + süre (gerçek Go iletisi "resets in 1d 9h" dahil)
{
  const simdi = yerel(2026, 11, 6, 10, 0);
  const t = simdi.getTime();
  assert.equal(ms(acilisZamani('please try again in 45 minutes', simdi)), t + 45 * 60e3);
  assert.equal(ms(acilisZamani('try again in 2 hours', simdi)), t + 2 * 3600e3);
  assert.equal(ms(acilisZamani('quota reset in 5h', simdi)), t + 5 * 3600e3);
  assert.equal(ms(acilisZamani('limit reached (monthly, resets in 1d 9h). To keep going now, turn on Extra Usage', simdi)), t + 33 * 3600e3, 'gün + saat');
  assert.equal(ms(acilisZamani('resets in 3d', simdi)), t + 72 * 3600e3, 'yalnız gün');
}
// Senaryo 3: bilgi yok → null; yenilenme'nin dönüşü değişmez (story 235 sözleşmesi)
{
  const simdi = yerel(2026, 11, 6, 10, 0);
  assert.equal(acilisZamani('GoUsageLimitError: go usage limit reached for this month', simdi), null);
  assert.equal(acilisZamani('', simdi), null);
  assert.equal(acilisZamani(null, simdi), null);
  assert.deepEqual(yenilenme('limit hit, resets at 3pm', simdi), { saat: '15:00' });
}

// Senaryo 1 ve 3 (koşturucu): kota yüzünden çıkış 6 verince durum.json'a acilis yazar / yazmaz
const VAR = (f) => `node -e "process.exit(require('fs').existsSync('${f}')?0:1)"`;
const plan = `Yürütücü: opencode\nModeller: m/a\n\n## K\n- [ ] 1. İş\n  - Kapı: \`${VAR('cikti.txt')}\`\n`;
function kotaKosusu(ileti) {
  const T = gecici(); const R = join(T, 'repo');
  depo({ 'PLAN.md': plan }, { R }); commit(R);
  const OC = stub(T, `olay({ type: 'error', error: { name: 'GoUsageLimitError', data: { message: ${JSON.stringify(ileti)} } } });`);
  const r = kos(join(KOK, 'mdk-adim.mjs'), ['1'], { cwd: R, env: { STUB_DIR: T, MDK_OPENCODE: OC, POLL: '1', DENEME: '1', SURE: '30', MDK_KILIT: join(T, 'kilit'), MDK_GECICI_BEKLE_MS: '50' } });
  let durum = null; try { durum = JSON.parse(oku(join(R, 'durum.json'))); } catch {}
  return { r, durum };
}
{
  const once = Date.now();
  const { r, durum } = kotaKosusu('go usage limit reached for this month, resets in 2h');
  assert.equal(r.kod, 6, `çıkış 6 olmalı:\n${r.cikti}`);
  assert.ok(durum, 'durum.json okunur');
  assert.equal(durum.durum, 'saglayici');
  assert.equal(typeof durum.acilis, 'string', `durum.json acilis içermeli: ${JSON.stringify(durum)}`);
  const fark = ms(durum.acilis) - once;
  assert.ok(fark > 2 * 3600e3 - 5 * 60e3 && fark < 2 * 3600e3 + 5 * 60e3, `acilis ≈ şimdi + 2 saat (fark ${fark} ms)`);
}
{
  const { r, durum } = kotaKosusu('go usage limit reached for this month');
  assert.equal(r.kod, 6, `çıkış 6 olmalı:\n${r.cikti}`);
  assert.equal(durum.durum, 'saglayici');
  assert.ok(!('acilis' in durum), 'saat bilgisi yoksa acilis alanı yok');
}
console.log('kota-acilis.test ok');
