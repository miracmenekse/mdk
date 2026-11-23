// Kapı (adım 228): Epic'e çevirirken ayarın PLAN.md'ye geçmesi (- Personalar: alanı)
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parse } from '../panel/plan.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { KOK, depo, commit } from './yardim.mjs';

// --- Bölüm 1: panel/plan.mjs - parse() ayrıştırıcısında Personalar alanı ---

// 1.1 Geçerli Personalar alanı ayrıştırma
const plan1 = `## Epic 10 — Örnek
- Personalar: Bilişsel Yük Bekçisi=agir, UI/UX Uzmanı=hayir
- [ ] 1. Adım
  - Kapı: \`true\`
`;
const p1 = parse(plan1);
const kat1 = p1.kategoriler.find((k) => k.no === '10');
assert.ok(kat1, 'Epic 10 kategorisi bulunmalı');
assert.deepEqual(
  kat1.personaAyar,
  { 'Bilişsel Yük Bekçisi': 'agir', 'UI/UX Uzmanı': 'hayir' },
  'kategori.personaAyar geçerli personalar nesnesine ayrıştırılmalı'
);

// 1.2 Boşluklu biçimlendirme kırpılmalı (trim)
const plan2 = `## Epic 11 — Boşluklu
- Personalar:   A = agir ,   B = hayir  
- [ ] 1. Adım
  - Kapı: \`true\`
`;
const p2 = parse(plan2);
const kat2 = p2.kategoriler.find((k) => k.no === '11');
assert.deepEqual(kat2.personaAyar, { A: 'agir', B: 'hayir' }, 'anahtar ve değerler kırpılmalı');

// 1.3 Geçersiz parçaların yok sayılması ({ad: 'agir'|'hayir'})
const plan3 = `## Epic 12 — Karışık
- Personalar: Ad1=agir, Gecersiz=orta, Ad2=hayir, Hatali=evet, Eksik=, =agir, sadeceMetin
- [ ] 1. Adım
  - Kapı: \`true\`
`;
const p3 = parse(plan3);
const kat3 = p3.kategoriler.find((k) => k.no === '12');
assert.deepEqual(
  kat3.personaAyar,
  { Ad1: 'agir', Ad2: 'hayir' },
  'yalnız agir ve hayir değerleri alınmalı, geçersiz parçalar yok sayılmalı'
);

// 1.4 Varsayılan null durumları (ayarsız, tamamen geçersiz veya boş)
const plan4 = `## Epic 13 — Ayarsız
- Durum: analiz
- [ ] 1. Adım
  - Kapı: \`true\`
`;
const p4 = parse(plan4);
const kat4 = p4.kategoriler.find((k) => k.no === '13');
assert.equal(kat4.personaAyar, null, 'Personalar satırı yokken personaAyar null olmalı');

const plan5 = `## Epic 14 — Hepsi Geçersiz
- Personalar: Tanimsiz=orta, Baska=bilinmeyen
- [ ] 1. Adım
  - Kapı: \`true\`
`;
const p5 = parse(plan5);
const kat5 = p5.kategoriler.find((k) => k.no === '14');
assert.equal(kat5.personaAyar, null, 'geçerli parça yoksa personaAyar varsayılan null olmalı');

const plan6 = `## Epic 15 — Boş
- Personalar:   
- [ ] 1. Adım
  - Kapı: \`true\`
`;
const p6 = parse(plan6);
const kat6 = p6.kategoriler.find((k) => k.no === '15');
assert.equal(kat6.personaAyar, null, 'boş Personalar satırında personaAyar null olmalı');

// 1.5 Adım altındaki Personalar kategoriye yazılmaz
const plan7 = `## Epic 16 — Adım Alanı
- [ ] 1. Adım
  - Personalar: Gizli=agir
  - Kapı: \`true\`
`;
const p7 = parse(plan7);
const kat7 = p7.kategoriler.find((k) => k.no === '16');
assert.equal(kat7.personaAyar, null, 'adım altındaki Personalar satırı kategoriye yazılmamalı');


// --- Bölüm 2: mdk-epic.mjs ac komut satırı davranışı ---

const epicBetik = join(KOK, 'mdk-epic.mjs');

// 2.1 --personalar parametresi ile ac komutu
const repo1 = depo({
  'PLAN.md': '# Proje\n\n## Sonraki iyileştirmeler\n',
  'is1.md': '# İş 1\nDetay 1\n',
});
commit(repo1, 'ilk');

const r1 = spawnSync(process.execPath, [
  epicBetik,
  'ac',
  'Persona Ayarlı Epic',
  'is1.md',
  '--personalar',
  'Bilişsel Yük Bekçisi=agir, UI/UX Uzmanı=hayir',
], { cwd: repo1, encoding: 'utf8' });

assert.equal(r1.status, 0, `mdk-epic.mjs ac --personalar ile başarılı çıkmalı: ${r1.stderr}`);
const no1 = r1.stdout.trim().split('\n').pop().trim();
assert.ok(/^\d+$/.test(no1), `çıktıda epic numarası basılmalı: ${r1.stdout}`);

const planIcerik1 = readFileSync(join(repo1, 'PLAN.md'), 'utf8');
assert.ok(
  planIcerik1.includes(`## Epic ${no1} — Persona Ayarlı Epic`),
  'PLAN.md içinde yeni Epic başlığı açılmalı'
);
assert.ok(
  /-\s+Personalar:\s*Bilişsel Yük Bekçisi=agir,\s*UI\/UX Uzmanı=hayir/.test(planIcerik1),
  'Epic başlığının altına - Personalar: satırı yazılmalı'
);

const parsedRepo1 = parse(planIcerik1);
const katRepo1 = parsedRepo1.kategoriler.find((k) => k.no === no1);
assert.ok(katRepo1, 'oluşturulan epic parse edilebilmeli');
assert.deepEqual(katRepo1.personaAyar, {
  'Bilişsel Yük Bekçisi': 'agir',
  'UI/UX Uzmanı': 'hayir',
}, 'PLAN.md parse edildiğinde personaAyar okunabilmeli');

// 2.2 Ayarsız işte --personalar verilmez ve - Personalar: satırı eklenmez
const repo2 = depo({
  'PLAN.md': '# Proje\n\n## Sonraki iyileştirmeler\n',
  'is2.md': '# İş 2\nDetay 2\n',
});
commit(repo2, 'ilk');

const r2 = spawnSync(process.execPath, [
  epicBetik,
  'ac',
  'Ayarsız Standart Epic',
  'is2.md',
], { cwd: repo2, encoding: 'utf8' });

assert.equal(r2.status, 0, `mdk-epic.mjs ac ayarsız başarılı çıkmalı: ${r2.stderr}`);
const no2 = r2.stdout.trim().split('\n').pop().trim();
const planIcerik2 = readFileSync(join(repo2, 'PLAN.md'), 'utf8');
assert.ok(
  planIcerik2.includes(`## Epic ${no2} — Ayarsız Standart Epic`),
  'PLAN.md içinde ayarsız epic açılmalı'
);
assert.ok(
  !planIcerik2.includes('- Personalar:'),
  'ayarsız işte - Personalar: satırı eklenmemeli'
);
const parsedRepo2 = parse(planIcerik2);
const katRepo2 = parsedRepo2.kategoriler.find((k) => k.no === no2);
assert.equal(katRepo2.personaAyar, null, 'ayarsız epicte personaAyar null olmalı');


// --- Bölüm 3: panel/sunucu.mjs - /api/yapilacak-epic uç noktası ---

const G = mkdtempSync(join(tmpdir(), 'epic-personalar-'));
const sahteBetik = join(G, 'sahte-epic.mjs');
writeFileSync(
  sahteBetik,
  `import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
appendFileSync(${JSON.stringify(join(G, 'cagrilar.jsonl'))}, JSON.stringify(args) + '\\n');
process.stdout.write('55\\n');
process.exit(0);
`
);

process.env.MDK_EPIC_BETIK = sahteBetik;

const liste = [
  {
    id: 1,
    baslik: 'Persona Ayarlı Görev',
    not: 'not 1',
    durum: 'bekliyor',
    epic: null,
    personalar: {
      'Bilişsel Yük Bekçisi': 'agir',
      'UI/UX Uzmanı': 'hayir',
    },
  },
  {
    id: 2,
    baslik: 'Ayarsız Görev',
    not: 'not 2',
    durum: 'bekliyor',
    epic: null,
  },
  {
    id: 3,
    baslik: 'Boş Ayarlı Görev',
    not: 'not 3',
    durum: 'bekliyor',
    epic: null,
    personalar: {},
  },
];

const repoSunucu = depo({
  'PLAN.md': '# MDK\n',
  'yapilacaklar.json': JSON.stringify(liste, null, 2) + '\n',
});
commit(repoSunucu, 'ilk');

const s = await baslat(repoSunucu, 0);
const kok = `http://127.0.0.1:${s.port}`;

try {
  // 3.1 personalar ayarı olan iş
  const res1 = await fetch(`${kok}/api/yapilacak-epic`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: 1 }),
  });
  assert.equal(res1.status, 200, 'ayarlı iş için 200 dönmeli');
  const json1 = await res1.json();
  assert.equal(json1.tamam, true);

  // 3.2 ayarsız iş
  const res2 = await fetch(`${kok}/api/yapilacak-epic`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: 2 }),
  });
  assert.equal(res2.status, 200, 'ayarsız iş için 200 dönmeli');
  const json2 = await res2.json();
  assert.equal(json2.tamam, true);

  // 3.3 personalar: {} olan iş
  const res3 = await fetch(`${kok}/api/yapilacak-epic`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: 3 }),
  });
  assert.equal(res3.status, 200, 'boş ayarlı iş için 200 dönmeli');

  // Çağrıları incele
  const cagrilar = readFileSync(join(G, 'cagrilar.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));

  assert.equal(cagrilar.length, 3, 'toplam 3 çağrı yapılmış olmalı');

  // 1. çağrıda --personalar olmalı
  const cagri1 = cagrilar[0];
  assert.equal(cagri1[0], 'ac');
  assert.equal(cagri1[1], 'Persona Ayarlı Görev');
  const personalarIdx = cagri1.indexOf('--personalar');
  assert.ok(personalarIdx !== -1, 'ayarlı işte --personalar argümanı geçilmeli');
  const personalarArg = cagri1[personalarIdx + 1];
  assert.ok(personalarArg, '--personalar argüman değeri bulunmalı');
  assert.ok(personalarArg.includes('Bilişsel Yük Bekçisi=agir'), 'Bilişsel Yük Bekçisi=agir içermeli');
  assert.ok(personalarArg.includes('UI/UX Uzmanı=hayir'), 'UI/UX Uzmanı=hayir içermeli');

  // 2. çağrıda --personalar OLMAMALI
  const cagri2 = cagrilar[1];
  assert.equal(cagri2[0], 'ac');
  assert.equal(cagri2[1], 'Ayarsız Görev');
  assert.equal(cagri2.includes('--personalar'), false, 'ayarsız işte --personalar geçilmemeli');

  // 3. çağrıda (boş personalar) --personalar OLMAMALI
  const cagri3 = cagrilar[2];
  assert.equal(cagri3.includes('--personalar'), false, 'boş personalar ayarında --personalar geçilmemeli');
} finally {
  delete process.env.MDK_EPIC_BETIK;
  await s.kapat();
}


// --- Bölüm 4: Uçtan uca sunucu + gerçek mdk-epic.mjs doğrulaması ---

const repoE2E = depo({
  'PLAN.md': '# MDK Plan\n\n## Sonraki iyileştirmeler\n',
  'yapilacaklar.json': JSON.stringify([
    {
      id: 10,
      baslik: 'E2E Epic Görevi',
      not: 'detay',
      durum: 'bekliyor',
      epic: null,
      personalar: {
        'Bilişsel Yük Bekçisi': 'agir',
        'UI/UX Uzmanı': 'hayir',
      },
    },
  ], null, 2) + '\n',
});
commit(repoE2E, 'ilk');

const sE2E = await baslat(repoE2E, 0);
try {
  const rE2E = await fetch(`http://127.0.0.1:${sE2E.port}/api/yapilacak-epic`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: 10 }),
  });
  assert.equal(rE2E.status, 200);
  const jE2E = await rE2E.json();
  assert.equal(jE2E.tamam, true);

  const planSonuc = readFileSync(join(repoE2E, 'PLAN.md'), 'utf8');
  assert.ok(planSonuc.includes(`## Epic ${jE2E.epic} — E2E Epic Görevi`));
  assert.ok(
    /-\s+Personalar:\s*Bilişsel Yük Bekçisi=agir,\s*UI\/UX Uzmanı=hayir/.test(planSonuc) ||
    /-\s+Personalar:\s*UI\/UX Uzmanı=hayir,\s*Bilişsel Yük Bekçisi=agir/.test(planSonuc),
    'PLAN.md dosyasında - Personalar: satırı bulunmalı'
  );

  const pE2E = parse(planSonuc);
  const katE2E = pE2E.kategoriler.find((k) => k.no === String(jE2E.epic));
  assert.ok(katE2E);
  assert.deepEqual(katE2E.personaAyar, {
    'Bilişsel Yük Bekçisi': 'agir',
    'UI/UX Uzmanı': 'hayir',
  });
} finally {
  await sE2E.kapat();
}

console.log('epic-personalar-alan.test ok');
