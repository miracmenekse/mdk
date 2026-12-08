// Kapı: PLAN adım 334 — bağımsızlık hesabına kapı dosyaları da girer.
// storyDosyalari: `- Kapı:` içindeki `node <yol>` yolları ve `- Ne:` altındaki girintili satırlardaki yollar da sayılır.
import assert from 'node:assert/strict';
import { storyDosyalari, baslatilabilir } from '../mdk-bagimsiz.mjs';

const PLAN = `Görev kod: a/x, a/y, a/z

## Epic 9 — Bağımsız
- [ ] 1. Bir
  - Ne: \`a.mjs:1-20\`
  - Kapı: \`node test/ortak.test.mjs\`
- [ ] 2. İki
  - Ne: \`b.mjs:1-20\`
  - Kapı: \`node test/ortak.test.mjs\`
- [ ] 3. Üç
  - Ne: \`c.mjs:1-20\`
  - Kapı: \`node -e "require('assert')(1)"\`
- [ ] 4. Dört
  - Ne: \`d.mjs:1-20\`
  - Kapı: \`node test/d.test.mjs && node test/hepsi.mjs\`
- [ ] 5. Beş
  - Ne: \`e.mjs:1-20\`.
    - \`f.mjs\` içinde yardımcı; \`g/h.json\` yazılır.
  - Kapı: \`node test/e.test.mjs\`
`;
const blok = (no) => {
  const i = PLAN.indexOf(`- [ ] ${no}.`);
  const j = PLAN.indexOf('\n- [ ] ', i + 1);
  return PLAN.slice(i, j < 0 ? undefined : j);
};

// Senaryo 1: farklı kod ama aynı test dosyası → yalnız küçük numaralı başlar.
{
  assert.ok(storyDosyalari(blok(1)).dosyalar.includes('test/ortak.test.mjs'), 'Senaryo 1: kapı yolu dosyalara girmeli');
  assert.deepEqual(baslatilabilir(PLAN, [1, 2], []), [1], 'Senaryo 1: aynı kapı dosyasında yalnız küçük numaralı başlamalı');
}

// Senaryo 2: `node -e` kapısı → kapı yolu eklenmez.
{
  assert.deepEqual(storyDosyalari(blok(3)).dosyalar, ['c.mjs'], 'Senaryo 2: node -e kapısından yol eklenmemeli');
  assert.equal(storyDosyalari(blok(3)).tekil, false, 'Senaryo 2: Ne yolu olan story tekil değil');
}

// Senaryo 3: kapı test/hepsi.mjs içeriyor → tekil.
{
  const b = storyDosyalari(blok(4));
  assert.ok(b.dosyalar.includes('test/d.test.mjs'), 'Senaryo 3: kapıdaki ilk test yolu sayılmalı');
  assert.equal(b.tekil, true, 'Senaryo 3: kapıda test/hepsi.mjs olan story tekil olmalı');
}

// Senaryo 4: Ne altındaki girintili satırlardaki yollar da sayılır.
{
  const d = storyDosyalari(blok(5)).dosyalar;
  for (const y of ['e.mjs', 'f.mjs', 'g/h.json', 'test/e.test.mjs']) assert.ok(d.includes(y), `Senaryo 4: ${y} sayılmalı: ${d.join(', ')}`);
}

console.log('bagimsiz-kapi ok');
