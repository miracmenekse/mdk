// Kapı: story 249 — gerçek Electron penceresinde uçtan uca denetim (DevTools protokolüyle)
// Electron ikilisi yoksa atlanır (çıkış 0, "atlandı" basar). Pencere electronAc() ile görünmez açılır.
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ELECTRON, depo, commit, electronAc } from './yardim.mjs';

if (!ELECTRON) {
  console.log('uygulama-ekran-e2e atlandı (Electron ikilisi yok)');
  process.exit(0);
}

const PLAN = ['Kurallar (tüm adımlar için):', '- x', '', '## Epic 7 — Deneme Epic', '- Durum: gelistirme', '',
  '- [ ] 1. Deneme story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', ''].join('\n');
const R = depo({ 'PLAN.md': PLAN });
mkdirSync(join(R, 'epic', '7'), { recursive: true });
writeFileSync(join(R, 'epic', '7', 'is.md'), '# Deneme işi\n');
commit(R, 'ilk');

// Gerçek Claude asla açılmasın: terminal (story 258) sahte claude'u çalıştırır
const SAHTE_CLAUDE = join(R, '.sahte-claude');
writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
chmodSync(SAHTE_CLAUDE, 0o755);
const e = await electronAc({ proje: R, env: { MDK_CLAUDE: SAHTE_CLAUDE } });
const { degerlendir, bekle, hatalar } = e;

try {
  // Senaryo 1: açılınca Pano gerçek pencerede görünür, konsol hatası yok
  await bekle(`document.body.innerText.includes('Ne geliştirmek istiyorsun?')`, 'Pano');
  // Senaryo 3: durum çubuğu dolu
  await bekle(`/Orca (bağlı|kapalı)/.test(document.getElementById('durum')?.innerText || '')`, 'durum çubuğu');
  // Senaryo 1 (devam): stil.css yüklü
  assert.equal(await degerlendir(`[...document.styleSheets].some((s) => (s.href || '').endsWith('stil.css'))`), true, 'stil.css yüklü');
  // Senaryo 2: soldaki Epic'e tıklanınca ayrıntı açılır
  await bekle(`!!document.querySelector('[data-epic="7"]')`, 'Epic satırı');
  await degerlendir(`document.querySelector('[data-epic="7"]').click()`);
  await bekle(`document.body.innerText.includes('Deneme story') && document.body.innerText.includes('Verilen x, olunca y, beklenen z')`, 'Epic ayrıntısı');
  // Senaryo 4: PLAN değişince açık ekran kendiliğinden yenilenir
  writeFileSync(join(R, 'PLAN.md'), PLAN.replace('Deneme story', 'Değişen story'));
  await bekle(`document.body.innerText.includes('Değişen story')`, 'canlı yenileme');
  assert.deepEqual(hatalar.filter(Boolean), [], 'konsol hatası olmamalı');
} finally {
  await e.kapat();
}

console.log('uygulama-ekran-e2e ok');
