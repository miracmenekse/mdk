// Kapı: story 256 — planlayıcıya tek onay biçimi: ilk istem, esit/planlayici.md ve CLAUDE.md.
import assert from 'node:assert/strict';
import { KOK, oku, join } from './yardim.mjs';

const { ilkIstem } = await import('../uygulama/ekran/ekran.mjs');

// Senaryo 1: Pano'dan gelen işin ilk istemi plan biçimini, Hazır çözümü ve onaydan sonra story yazmamayı söyler
{
  const istem = ilkIstem(70, 'Deneme işi');
  assert.match(istem, /Epic 70 \(Deneme işi\) için planlayıcısın/, 'Senaryo 1: eski giriş cümlesi korunur');
  assert.match(istem, /node mdk-epic\.mjs durum/, 'Senaryo 1: durum komutu korunur');
  assert.match(istem, /Verilen…, olunca…, beklenen…/, 'Senaryo 1: senaryo biçimi korunur');
  assert.match(istem, /PLAN\.md biçim/, 'Senaryo 1: story\'lerin PLAN.md biçiminde verilmesi istenir');
  assert.ok(istem.includes('- [ ] N.'), 'Senaryo 1: story satırı biçimi (- [ ] N.) söylenir');
  for (const alan of ['Kabul', 'Ne', 'Kapı']) assert.match(istem, new RegExp(`\\b${alan}\\b`), `Senaryo 1: ${alan} alanı söylenir`);
  assert.match(istem, /## Hazır çözüm/, 'Senaryo 1: planda Hazır çözüm bölümü istenir');
  assert.match(istem, /onay[^.]*story[^.]*yazma|story[^.]*yazma[^.]*onay/i, 'Senaryo 1: onaydan sonra story yazmaması söylenir');
}

// Senaryo 2: esit/planlayici.md tek onay maddesi aynı biçimi ve onayın story'leri kendiliğinden yazdığını anlatır
{
  const kural = oku(join(KOK, 'esit/planlayici.md'));
  const madde = kural.split('\n').find((s) => /^- .*[Tt]ek onay/.test(s));
  assert.ok(madde, 'Senaryo 2: "tek onay" maddesi var');
  assert.ok(madde.includes('plan-onay'), 'Senaryo 2: madde plan-onay komutunu anar');
  assert.ok(madde.includes('- [ ] N.'), 'Senaryo 2: madde story biçimini söyler');
  for (const alan of ['Kabul', 'Ne', 'Kapı', 'Hazır çözüm']) assert.ok(madde.includes(alan), `Senaryo 2: maddede ${alan}`);
  assert.match(madde, /yeniden yazma|kendin yazma|tekrar yazma/, 'Senaryo 2: onaydan sonra story\'leri yeniden yazmaması söylenir');
}

// Senaryo 3: CLAUDE.md "adımları yalnız Claude yazar" kuralının yerinde plan-onay istisnasını yazar
{
  const md = oku(join(KOK, 'CLAUDE.md'));
  assert.ok(!/adımları yalnız Claude yazar\.\s*$/m.test(md), 'Senaryo 3: istisnasız eski kural kalmaz');
  const satir = md.split('\n').find((s) => /Görev` satırını yazar/.test(s));
  assert.ok(satir, 'Senaryo 3: panel yazım kuralı satırı yerinde');
  assert.ok(satir.includes('plan-onay'), 'Senaryo 3: aynı satırda onaylanan planı plan-onay\'ın yazdığı söylenir');
  const akis = md.split('\n').find((s) => /`epic <no> onay` gelince/.test(s));
  assert.ok(akis && /plan-onay|tek onay/i.test(md.slice(md.indexOf(akis), md.indexOf(akis) + 600)), 'Senaryo 3: Epic onay akışında tek onay anılır');
}

console.log('planlayici-tek-onay: tamam');
