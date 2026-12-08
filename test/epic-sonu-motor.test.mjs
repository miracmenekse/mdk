// Kapı: PLAN adım 341 — Epic sonu kendiliğinden: inceleme, sadelik raporu, arşiv ve pano tek adımda.
// Motor (uygula) olay bir Epic'i tamamladığında: sadelik raporu epic/<no>/is.md'ye, pano "bitti" ve arşiv aynı commit'te.
// Planda `Görev inceleme:` varsa `mdk-motor.mjs inceleme <epic> <story>` arka planda başlar (betik MDK_INCELE_BETIGI ile
// değişir), "UYUM: N" sonucunu inceleme_sonuclandi olayı olarak yazar; uyum < 80 → Epic "inceleme_bekliyor", bekçi bulgusu.
import assert from 'node:assert/strict';
import { commit, depo, gecici, git, join, oku, uyu, writeFileSync } from './yardim.mjs';
import { storySonucu } from '../mdk-motor.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';
import { denetle } from '../mdk-bekci.mjs';

const IS = '# iş\n\n## Sadelik öngörüsü\n- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0\n- Kod: dosya 1, satır ~20, yeni dosya 1, yeni bağımlılık 0\n';
const planMetni = (inceleme) => `Yürütücü: opencode
${inceleme ? 'Görev inceleme: m/i\n' : ''}
## Epic 3 — Eski bir
- Durum: gelistirme

- [x] 1. Bir
  - Kapı: \`node -e "0"\`

## Epic 4 — Eski iki
- Durum: gelistirme

- [x] 2. İki
  - Kapı: \`node -e "0"\`

## Epic 9 — Yeni
- Durum: gelistirme

- [x] 5. Beş
  - Kapı: \`node -e "0"\`
- [ ] 6. Altı
  - Kapı: \`node -e "0"\`
`;
const PANO = JSON.stringify([{ id: 1, metin: 'yeni iş', durum: 'bekliyor', epic: 9 }], null, 2) + '\n';

function kur({ inceleme = false } = {}) {
  const R = depo({ 'PLAN.md': planMetni(inceleme), 'epic/9/is.md': IS, 'yapilacaklar.json': PANO, 'src/a.mjs': 'export const a = 1;\n' });
  commit(R, 'ilk');
  return R;
}
const epic9 = (R) => { const e = indirge(olaylariOku(R).olaylar).epicler; return Array.isArray(e) ? e.find((x) => x.no === 9) : e[9]; };
async function olayBekle(R, tur, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const o = olaylariOku(R).olaylar.find((x) => x.tur === tur); if (o) return o; await uyu(100); }
  return null;
}
function sahteIncele(T, uyum) {
  const f = join(T, `incele-${uyum}.mjs`);
  writeFileSync(f, `console.log('UYUM: ${uyum}');\n`);
  return f;
}

// Senaryo 1: Epic'in son story'si birleşti → sadelik raporu, pano "bitti" ve arşiv tek commit'te.
{
  process.env.MDK_INCELE_OTO = '0';
  const R = kur();
  const s = await storySonucu(R, 6, ['story_basladi', 'story_birlesti'], { mesaj: 'adım 6: [x] işaretlendi (paralel)' });
  assert.ok(s.ok, 'Senaryo 1: motor sonucu ok: ' + JSON.stringify(s));
  assert.ok((s.raporlar || []).some((r) => /^Sadelik raporu:/.test(r)), 'Senaryo 1: rapor satırı döner: ' + JSON.stringify(s));
  const dosyalar = git(R, 'show', '--name-only', '--format=', 'HEAD').stdout.trim().split('\n');
  assert.match(git(R, 'log', '-1', '--format=%s').stdout, /^adım 6: /, 'Senaryo 1: tek commit, story konusu');
  for (const f of ['epic/9/is.md', 'yapilacaklar.json', 'PLAN-gecmis.md', 'PLAN.md']) assert.ok(dosyalar.includes(f), `Senaryo 1: ${f} aynı commit'te: ${dosyalar.join(', ')}`);
  assert.match(oku(join(R, 'epic/9/is.md')), /## Sadelik raporu/, 'Senaryo 1: is.md\'de rapor');
  assert.equal(JSON.parse(oku(join(R, 'yapilacaklar.json')))[0].durum, 'bitti', 'Senaryo 1: pano bitti');
  assert.match(oku(join(R, 'PLAN-gecmis.md')), /Epic 3 — Eski bir/, 'Senaryo 1: en eski tamamlanan Epic arşivde');
  assert.equal(git(R, 'status', '--porcelain').stdout.trim(), '', 'Senaryo 1: ağaç temiz');
}

// Senaryo 2: planda Görev inceleme var → inceleme arka planda başlar, sonucu olay olarak yazılır.
{
  const T = gecici('epic-sonu-');
  process.env.MDK_INCELE_OTO = '1';
  process.env.MDK_INCELE_BETIGI = sahteIncele(T, 91);
  const R = kur({ inceleme: true });
  const s = await storySonucu(R, 6, ['story_basladi', 'story_birlesti'], { mesaj: 'adım 6: [x] işaretlendi (paralel)' });
  assert.ok(s.ok, 'Senaryo 2: motor sonucu ok');
  const o = await olayBekle(R, 'inceleme_sonuclandi');
  assert.ok(o, 'Senaryo 2: inceleme_sonuclandi olayı yazılmalı');
  assert.equal(Number(o.veri.no), 9, 'Senaryo 2: Epic no');
  assert.equal(Number(o.veri.story), 6, 'Senaryo 2: son story');
  assert.equal(o.veri.uyum, 91, 'Senaryo 2: uyum');
  await uyu(300);
  assert.equal(epic9(R)?.durum, 'tamamlandi', 'Senaryo 2: uyum ≥ 80 → tamamlandı kalır');
  assert.match(git(R, 'log', '-1', '--format=%s').stdout, /^epic 9: inceleme/, 'Senaryo 2: inceleme kendi commit\'inde');
}

// Senaryo 3: inceleme uyumu 80'in altında → Epic "inceleme_bekliyor", bekçi bulgu olarak gösterir.
{
  const T = gecici('epic-sonu-');
  process.env.MDK_INCELE_OTO = '1';
  process.env.MDK_INCELE_BETIGI = sahteIncele(T, 62);
  const R = kur({ inceleme: true });
  await storySonucu(R, 6, ['story_basladi', 'story_birlesti'], { mesaj: 'adım 6: [x] işaretlendi (paralel)' });
  assert.ok(await olayBekle(R, 'inceleme_sonuclandi'), 'Senaryo 3: olay yazılmalı');
  await uyu(300);
  assert.equal(epic9(R)?.durum, 'inceleme_bekliyor', 'Senaryo 3: Epic inceleme bekliyor');
  const d = denetle(R);
  assert.ok(d.ihlaller.some((x) => /9/.test(x) && /incele/i.test(x)), 'Senaryo 3: bekçi bulgusu: ' + JSON.stringify(d.ihlaller));
}

delete process.env.MDK_INCELE_OTO;
delete process.env.MDK_INCELE_BETIGI;
console.log('epic-sonu-motor ok');
