// Kapı: PLAN adım 391 — işçi birleştirmesi Epic sonu sadelik raporunu [x] commit'ine alır,
// ana kopyada stage'de iş bırakmaz; storySonucu yollar dizisini döndürür.
import assert from 'node:assert/strict';
import { KOK, commit, depo, gecici, git, join, kos, mkdirSync, oku, writeFileSync } from './yardim.mjs';
import { storySonucu } from '../mdk-motor.mjs';

const ISCI = join(KOK, 'mdk-isci.mjs');
const IS = '# iş\n\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n';
const PLAN = `Yürütücü: opencode
Modeller: m1

## Epic 9 — Dokuz
- Durum: gelistirme

- [ ] 7. Yedi
  - Kapı: \`node -e "0"\`

## Epic 10 — On
- Durum: gelistirme

- [ ] 8. Sekiz
  - Kapı: \`node -e "0"\`
`;
const temiz = (R) => git(R, 'status', '--porcelain').stdout.trim() === '';
const konu = (R) => git(R, 'log', '-1', '--format=%s', 'HEAD').stdout.trim();
const dosyalar = (R) => git(R, 'show', '--name-only', '--format=', 'HEAD').stdout.trim().split('\n').filter(Boolean);

function sahteBetik(T) {
  const yol = join(T, 'sahte-adim.mjs');
  writeFileSync(yol, `import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
writeFileSync('yeni-' + process.argv[2] + '.txt', 'yeni\\n');
spawnSync('git', ['add', '-A']);
spawnSync('git', ['commit', '-qm', 'isci ' + process.argv[2]]);
`);
  return yol;
}

const T = gecici('isci-rapor-'), R = join(T, 'proje');
const kilit = join(T, 'kilit');
mkdirSync(kilit, { recursive: true });
const betik = sahteBetik(T);
depo({ 'PLAN.md': PLAN, 'epic/9/is.md': IS }, { R });
commit(R, 'c0');

// Senaryo 1: Epic 9'un tek açık story'si 7 birleşir → rapor [x] commit'inde, ağaç temiz, rapor satırı yazılı ve basılır.
{
  const r = kos(ISCI, ['7'], { cwd: R, env: { MDK_ADIM_BETIGI: betik, MDK_KILIT: kilit } });
  assert.equal(r.kod, 0, 'Senaryo 1: işçi çıkış 0\n' + r.cikti);
  assert.ok(temiz(R), 'Senaryo 1: git status --porcelain boş olmalı: ' + git(R, 'status', '--porcelain').stdout);
  assert.equal(konu(R), 'adım 7: [x] işaretlendi (paralel)', 'Senaryo 1: HEAD konusu');
  assert.ok(dosyalar(R).includes('epic/9/is.md'), 'Senaryo 1: HEAD dosyalarında epic/9/is.md olmalı: ' + dosyalar(R).join(', '));
  assert.match(oku(join(R, 'epic/9/is.md')), /^Sadelik raporu: /m, 'Senaryo 1: is.md\'de sadelik raporu satırı yazılı');
  assert.match(r.cikti, /Sadelik raporu: /, 'Senaryo 1: rapor satırı çıktıya basılmalı\n' + r.cikti);
}

// Senaryo 2: bu durumdan sonra Epic 10'un story'si 8 için ikinci işçi koşusu başarıyla birleşir.
{
  const r = kos(ISCI, ['8'], { cwd: R, env: { MDK_ADIM_BETIGI: betik, MDK_KILIT: kilit } });
  assert.equal(r.kod, 0, 'Senaryo 2: işçi çıkış 0\n' + r.cikti);
  assert.match(oku(join(R, 'PLAN.md')), /^- \[x\] 8\. Sekiz$/m, 'Senaryo 2: [x] 8 işaretli');
}

// Senaryo 3: Epic 9'da iki açık story (7, 8) → yalnız 7 birleşir, is.md değişmez, ağaç temiz.
{
  const T3 = gecici('isci-rapor-'), R3 = join(T3, 'proje'), kilit3 = join(T3, 'kilit');
  mkdirSync(kilit3, { recursive: true });
  depo({
    'PLAN.md': `Yürütücü: opencode
Modeller: m1

## Epic 9 — Dokuz
- Durum: gelistirme

- [ ] 7. Yedi
  - Kapı: \`node -e "0"\`

- [ ] 8. Sekiz
  - Kapı: \`node -e "0"\`
`,
    'epic/9/is.md': IS,
  }, { R: R3 });
  commit(R3, 'c0');
  const once = oku(join(R3, 'epic/9/is.md'));
  const r = kos(ISCI, ['7'], { cwd: R3, env: { MDK_ADIM_BETIGI: sahteBetik(T3), MDK_KILIT: kilit3 } });
  assert.equal(r.kod, 0, 'Senaryo 3: işçi çıkış 0\n' + r.cikti);
  const plan = oku(join(R3, 'PLAN.md'));
  assert.match(plan, /^- \[x\] 7\. Yedi$/m, 'Senaryo 3: yalnız 7 birleşti');
  assert.match(plan, /^- \[ \] 8\. Sekiz$/m, 'Senaryo 3: 8 açık kaldı');
  assert.equal(oku(join(R3, 'epic/9/is.md')), once, 'Senaryo 3: epic/9/is.md bayt bayt aynı');
  assert.ok(temiz(R3), 'Senaryo 3: ağaç temiz: ' + git(R3, 'status', '--porcelain').stdout);
}

// Senaryo 4: storySonucu Epic'i tamamlayınca dönüşte yollar dizisi rapor ve günlük yollarını içerir.
{
  const R4 = depo({
    'PLAN.md': `Yürütücü: opencode
Modeller: m1

## Epic 9 — Dokuz
- Durum: gelistirme

- [x] 5. Beş
  - Kapı: \`node -e "0"\`

- [ ] 6. Altı
  - Kapı: \`node -e "0"\`
`,
    'epic/9/is.md': IS,
  });
  commit(R4, 'c0');
  const onceki = process.env.MDK_INCELE_OTO;
  process.env.MDK_INCELE_OTO = '0';
  try {
    const s = await storySonucu(R4, 6, ['story_basladi', 'story_birlesti'], { sahne: true });
    assert.ok(s && s.ok, 'Senaryo 4: motor sonucu ok: ' + JSON.stringify(s));
    assert.ok(Array.isArray(s.yollar), 'Senaryo 4: dönüşte yollar dizisi olmalı: ' + JSON.stringify(s));
    assert.ok(s.yollar.includes('epic/9/is.md'), 'Senaryo 4: yollar epic/9/is.md içermeli: ' + JSON.stringify(s.yollar));
    assert.ok(s.yollar.includes('.mdk/olaylar.jsonl'), 'Senaryo 4: yollar .mdk/olaylar.jsonl içermeli: ' + JSON.stringify(s.yollar));
  } finally {
    if (onceki === undefined) delete process.env.MDK_INCELE_OTO;
    else process.env.MDK_INCELE_OTO = onceki;
  }
}

console.log('isci-rapor-commit ok');
