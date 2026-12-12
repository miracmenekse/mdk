// Kapı: PLAN adım 366 — Epic iptal penceresi Vazgeç/İptal et ile kapanır, tek pencere kalır;
// tamamlanmış Epic'te iptal düğmesi çizilmez.
// Senaryo 1-3 gerçek Electron penceresinde geçici bir depo kopyasıyla, Senaryo 4-5 saf epicKararHtml ile.
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ELECTRON, electronAc, depo, commit, uyu } from './yardim.mjs';

const { epicKararHtml } = await import('../uygulama/ekran/epic.mjs');

// Epic bölümünün `- Durum:` değerini PLAN metninden okur.
const bolumDurum = (plan, no) => {
  for (const bolum of String(plan).split(/\n(?=## )/)) {
    if (!new RegExp(`^## Epic ${no}\\b`).test(bolum)) continue;
    const m = bolum.match(/^- Durum:\s*(\S+)/m);
    return m ? m[1] : null;
  }
  return null;
};
const planOku = (R) => {
  try { return readFileSync(join(R, 'PLAN.md'), 'utf8'); } catch { return ''; }
};

if (!ELECTRON) {
  console.log('epic-iptal-pencere-e2e gerçek pencere bölümü atlandı (Electron ikilisi yok)');
} else {
  const PLAN = [
    'Görev kod: m/a', '',
    '## Epic 40 — İptal Penceresi', '- Durum: gelistirme', '',
    '- [ ] 1. Korunacak story', '  - Kabul: Verilen x, olunca y, beklenen z', '  - Kapı: `node -e 0`', '',
    '## Epic 41 — İptal Edilecek', '- Durum: gelistirme', '',
    '- [ ] 2. Silinecek story', '  - Kabul: Verilen a, olunca b, beklenen c', '  - Kapı: `node -e 0`', '',
  ].join('\n');

  const R = depo({
    'PLAN.md': PLAN,
    'epic/40/is.md': '# İptal Penceresi\n',
    'epic/41/is.md': '# İptal Edilecek\n',
  });
  commit(R, 'ilk');

  const SAHTE_CLAUDE = join(R, '.sahte-claude');
  writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
  chmodSync(SAHTE_CLAUDE, 0o755);
  mkdirSync(join(R, '.claude-projeler'), { recursive: true });

  const SINIR = setTimeout(() => { console.error('epic-iptal-pencere-e2e: 240 sn sınırı aşıldı'); process.exit(1); }, 240000);
  SINIR.unref();

  const e = await electronAc({ proje: R, env: { MDK_CLAUDE: SAHTE_CLAUDE, CLAUDE_PROJECTS: join(R, '.claude-projeler') }, log: false });

  try {
    const { degerlendir } = e;
    const kosulBekle = async (ifade, sure = 10000) => {
      const son = Date.now() + sure;
      while (Date.now() < son) {
        if (await degerlendir(ifade)) return true;
        await uyu(50);
      }
      return !!(await degerlendir(ifade));
    };
    const birSaniyede = (ifade) => kosulBekle(ifade, 1000);
    const durumBekle = async (no, beklenen, sure = 15000) => {
      const son = Date.now() + sure;
      let sonDeger = null;
      while (Date.now() < son) {
        sonDeger = bolumDurum(planOku(R), no);
        if (sonDeger === beklenen) return sonDeger;
        await uyu(100);
      }
      return sonDeger;
    };

    // Senaryo 1
    {
      assert.equal(await kosulBekle(`!!document.querySelector('#sol [data-epic="40"]')`, 20000), true, 'Senaryo 1: Epic 40 satırı görünür');
      await degerlendir(`document.querySelector('#sol [data-epic="40"]').click()`);
      assert.equal(await kosulBekle(`document.body.innerText.includes('Korunacak story')`), true, 'Senaryo 1: Epic 40 açılır');
      assert.equal(await kosulBekle(`!!document.querySelector('#sag [data-epic-iptal]')`), true, 'Senaryo 1: iptal düğmesi görünür');
      await degerlendir(`document.querySelector('#sag [data-epic-iptal]').click()`);
      assert.equal(await kosulBekle(`document.querySelectorAll('wa-dialog.epic-iptal-pencere[open]').length === 1`), true, 'Senaryo 1: iptal penceresi açılır');

      await degerlendir(`document.querySelector('wa-dialog.epic-iptal-pencere [data-epic-iptal-vazgec]').click()`);
      assert.equal(await birSaniyede(`document.querySelectorAll('wa-dialog.epic-iptal-pencere[open]').length === 0`), true, 'Senaryo 1: Vazgeç sonrası bir saniye içinde açık iptal penceresi kalmaz');
      await uyu(250);
      assert.equal(bolumDurum(planOku(R), '40'), 'gelistirme', 'Senaryo 1: Vazgeç sonrası Epic iptal edilmemiştir');
    }

    // Senaryo 2
    {
      for (let i = 0; i < 2; i++) {
        await degerlendir(`document.querySelector('#sag [data-epic-iptal]').click()`);
        assert.equal(await kosulBekle(`document.querySelectorAll('wa-dialog.epic-iptal-pencere[open]').length === 1`), true, `Senaryo 2: ${i + 1}. açılışta iptal penceresi açılır`);
        await degerlendir(`document.querySelector('wa-dialog.epic-iptal-pencere [data-epic-iptal-vazgec]').click()`);
        assert.equal(await birSaniyede(`document.querySelectorAll('wa-dialog.epic-iptal-pencere[open]').length === 0`), true, `Senaryo 2: ${i + 1}. Vazgeç iptal penceresini kapatır`);
      }

      await degerlendir(`document.querySelector('#sag [data-epic-iptal]').click()`);
      assert.equal(await kosulBekle(`document.querySelectorAll('wa-dialog.epic-iptal-pencere[open]').length === 1`), true, 'Senaryo 2: pencere üçüncü kez açılır');
      assert.equal(await degerlendir(`document.querySelectorAll('wa-dialog.epic-iptal-pencere').length`), 1, 'Senaryo 2: sayfada tek wa-dialog.epic-iptal-pencere kalır');
      await degerlendir(`document.querySelector('wa-dialog.epic-iptal-pencere [data-epic-iptal-vazgec]').click()`);
      await birSaniyede(`document.querySelectorAll('wa-dialog.epic-iptal-pencere[open]').length === 0`);
    }

    // Senaryo 3
    {
      assert.equal(await kosulBekle(`!!document.querySelector('#sol [data-epic="41"]')`, 20000), true, 'Senaryo 3: Epic 41 satırı görünür');
      await degerlendir(`document.querySelector('#sol [data-epic="41"]').click()`);
      assert.equal(await kosulBekle(`document.body.innerText.includes('Silinecek story') && !!document.querySelector('#sag [data-epic-iptal]')`), true, 'Senaryo 3: Epic 41 iptal düğmesiyle açılır');
      await degerlendir(`document.querySelector('#sag [data-epic-iptal]').click()`);
      assert.equal(await kosulBekle(`document.querySelectorAll('wa-dialog.epic-iptal-pencere[open]').length === 1`), true, 'Senaryo 3: iptal penceresi açılır');

      await degerlendir(`document.querySelector('wa-dialog.epic-iptal-pencere [data-epic-iptal-onay]').click()`);
      assert.equal(await birSaniyede(`document.querySelectorAll('wa-dialog.epic-iptal-pencere[open]').length === 0`), true, 'Senaryo 3: İptal et sonrası pencere bir saniye içinde kapanır');
      assert.equal(await durumBekle('41', 'iptal'), 'iptal', "Senaryo 3: Epic'in durumu iptal olur");
    }
  } finally {
    await e.kapat();
  }
}

// Senaryo 4
{
  const tamamlanan = { no: '30', ad: 'Epic 30 — Biten', durum: 'tamamlandi' };
  const h = epicKararHtml(tamamlanan, null);
  assert.doesNotMatch(h, /\bdata-epic-iptal\b/, "Senaryo 4: tamamlanmış Epic çıktısında data-epic-iptal düğmesi yoktur");
}

// Senaryo 5
{
  for (const durum of ['analiz', 'tasarim', 'gelistirme']) {
    const epik = { no: '31', ad: 'Epic 31 — Açık', durum };
    const h = epicKararHtml(epik, null);
    assert.match(h, /<wa-button\b[^>]*\bdata-epic-iptal\b/, `Senaryo 5: ${durum} durumundaki Epic çıktısında data-epic-iptal düğmesi vardır`);
  }
}

console.log('epic-iptal-pencere-e2e ok');
