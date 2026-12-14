// Kapı: PLAN adım 398 — uygulama ayar.json yukTavan değerini koşulara MDK_YUK_TAVAN olarak geçirir.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gecici } from './yardim.mjs';
import { ayarOku, ayarYaz } from '../uygulama/ayar.mjs';
import { kosuYoneticisi } from '../uygulama/kosu.mjs';

const T = gecici('yuk-tavan-');
const yaz = (ad, govde) => {
  const f = join(T, ad);
  writeFileSync(f, typeof govde === 'string' ? govde : JSON.stringify(govde));
  return f;
};

// Senaryo 1: ayar.json {yukTavan:2} → ayarOku yukTavan 2 döner.
{
  const f = yaz('tavan-2.json', { yukTavan: 2 });
  assert.equal(ayarOku(f).yukTavan, 2, 'Senaryo 1: yukTavan 2 okunmalı');
}

// Senaryo 2: yukTavan yok/0/'x' → null; ayarYaz verilmeyen yukTavan'ı korur.
{
  assert.equal(ayarOku(yaz('yok.json', { proje: '/x' })).yukTavan, null, 'Senaryo 2: yukTavan yoksa null olmalı');
  assert.equal(ayarOku(yaz('sifir.json', { yukTavan: 0 })).yukTavan, null, 'Senaryo 2: yukTavan 0 ise null olmalı');
  assert.equal(ayarOku(yaz('metin.json', { yukTavan: 'x' })).yukTavan, null, 'Senaryo 2: yukTavan "x" ise null olmalı');
  assert.equal(ayarOku(join(T, 'yok-dosya.json')).yukTavan, null, 'Senaryo 2: dosya yoksa yukTavan null olmalı');

  const f = yaz('koru.json', { yukTavan: 3 });
  ayarYaz(f, { proje: '/yeni' });
  assert.equal(ayarOku(f).yukTavan, 3, 'Senaryo 2: ayarYaz verilmeyen yukTavan değerini 3 olarak korumalı');
}

// Sahte spawn: çağrı seçeneklerini kaydeder, gerçek süreç açmaz.
function sahteSpawnKur() {
  const cagrilar = [];
  const spawn = (komut, args, secenekler = {}) => {
    cagrilar.push({ komut, args, secenekler });
    return {
      pid: 0,
      stdin: { end() {} },
      stdout: { on() {} },
      stderr: { on() {} },
      on() {},
      kill() {},
    };
  };
  return { spawn, cagrilar };
}

function projeKur() {
  const kok = gecici('yuk-tavan-proje-');
  writeFileSync(join(kok, 'PLAN.md'), [
    '## Epic 1 — Yuk',
    '- [ ] 91. Story 91',
    '  - Ne: `x.mjs:1-2`',
    '  - Kapı: `node -e 0`',
    '',
  ].join('\n'));
  return kok;
}

const sahteMdk = gecici('yuk-tavan-mdk-');
delete process.env.MDK_YUK_TAVAN;

// Senaryo 3: yukTavan () => 2 → başlatılan story'nin env.MDK_YUK_TAVAN değeri '2'.
{
  const { spawn, cagrilar } = sahteSpawnKur();
  const y = kosuYoneticisi({ kok: projeKur(), mdkKok: sahteMdk, yukTavan: () => 2, spawn });
  y.kostur([91]);
  assert.equal(cagrilar.length, 1, 'Senaryo 3: sahte spawn bir kez çağrılmalı');
  assert.equal(cagrilar[0].secenekler.env?.MDK_YUK_TAVAN, '2', 'Senaryo 3: env.MDK_YUK_TAVAN "2" olmalı');
  y.zamanlayiciBirak();
}

// Senaryo 4: yukTavan null dönerse env'de MDK_YUK_TAVAN anahtarı bulunmaz.
{
  const { spawn, cagrilar } = sahteSpawnKur();
  const y = kosuYoneticisi({ kok: projeKur(), mdkKok: sahteMdk, yukTavan: () => null, spawn });
  y.kostur([91]);
  assert.equal(cagrilar.length, 1, 'Senaryo 4: sahte spawn bir kez çağrılmalı');
  assert.equal(Object.hasOwn(cagrilar[0].secenekler.env ?? {}, 'MDK_YUK_TAVAN'), false, 'Senaryo 4: env\'de MDK_YUK_TAVAN anahtarı olmamalı');
  y.zamanlayiciBirak();
}

console.log('yuk-tavan-ayar ok');
process.exit(0);
