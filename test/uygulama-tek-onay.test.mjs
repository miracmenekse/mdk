// Kapı: story 255 — uygulamada tek onay. "Planı onayla" onaylanan planı `mdk-epic.mjs plan-onay` ile PLAN.md'ye yazar.
// Gerçek Claude çağrılmaz: sahte `sorgu`. Gerçek ExitPlanMode girdisi (ölçüldü 2026-12-06): { plan, planFilePath }.
import assert from 'node:assert/strict';
import { KOK, depo, commit, gecici, oku, join, writeFileSync } from './yardim.mjs';
import { oturumAc } from '../uygulama/oturum.mjs';
import { planOnayla, planOzeti } from '../uygulama/tek-onay.mjs';
import { bosDurum, olayIsle, akisHtml } from '../uygulama/ekran/sohbet.mjs';
import { epicAyrinti } from '../uygulama/ekran/epic.mjs';
import { parse } from '../panel/plan.mjs';

const PLAN = `Yürütücü: opencode
Kabul onayı: zorunlu

## Epic 8 — Yeni iş
- Durum: analiz

## Sonraki iyileştirmeler
`;
const IS = '# iş\n\n## Hazır çözüm\n- Aranan: x; bulunan: y\n';

const story = (no) => `- [ ] ${no}. Story ${no}\n  - Kabul: Verilen a, olunca b, beklenen c; Verilen d, olunca e, beklenen f; Verilen g, olunca h, beklenen i\n  - Ne: \`d${no}.mjs\`\n  - Kapı: \`node test/s${no}.test.mjs\``;
const IKI_STORY = `# Plan\n\nAçıklama.\n\n${story(20)}\n\n${story(21)}\n`;
const STORYSIZ = '# Plan\n\nYalnız düz metin.\n';

const bekle = (kosul, ms = 15000) => new Promise((coz, red) => {
  const bas = Date.now();
  const t = setInterval(() => {
    if (kosul()) { clearInterval(t); coz(); } else if (Date.now() - bas > ms) { clearInterval(t); red(new Error('zaman aşımı')); }
  }, 10);
});

// Sahte query: ExitPlanMode için canUseTool'u verilen girdiyle çağırır, kararı kaydeder.
function sahte(girdi) {
  const kayit = { karar: null, secenekler: null };
  const sorgu = ({ prompt, options }) => {
    kayit.secenekler = options;
    const it0 = prompt[Symbol.asyncIterator]();
    async function* akis() {
      await it0.next();
      yield { type: 'system', subtype: 'init', session_id: 's-1' };
      kayit.karar = await options.canUseTool('ExitPlanMode', girdi, { signal: new AbortController().signal });
      yield { type: 'result', subtype: 'success', total_cost_usd: 0, session_id: 's-1' };
    }
    const it = akis();
    it.setPermissionMode = async () => {};
    it.interrupt = async () => {};
    return it;
  };
  return { sorgu, kayit };
}

function kur() {
  const R = depo({ 'PLAN.md': PLAN, 'epic/8/is.md': IS });
  commit(R, 'ilk');
  return R;
}

// Oturumu açar; plan kartı gelince `karar(o, olay)` çağrılır. Olaylar ve sohbet durumu toplanır.
async function oturumKos({ R, girdi, karar }) {
  const { sorgu, kayit } = sahte(girdi);
  const olaylar = [];
  let durum = bosDurum();
  let o;
  o = oturumAc({
    kok: R, epic: 8, istem: 'planla', sorgu, mdkKok: KOK,
    planOnay: (plan) => planOnayla({ kok: R, mdkKok: KOK, epic: 8, plan }),
    olay: (x) => {
      olaylar.push(x);
      durum = olayIsle(durum, x);
      if (x.tur === 'plan') Promise.resolve(karar(o, x)).catch(() => {});
    },
  });
  await bekle(() => kayit.karar && olaylar.some((x) => x.tur === 'bitti'));
  return { kayit, olaylar, durum: () => durum };
}

// Senaryo 1: iki story'li plan → plan olayında özet, kartta "2 story · 6 senaryo"
{
  const R = kur();
  const plan = await planOzeti(IKI_STORY, KOK);
  assert.deepEqual(plan, { story: 2, senaryo: 6 }, 'Senaryo 1: planOzeti story ve senaryo sayısını verir');
  const { olaylar, durum } = await oturumKos({ R, girdi: { plan: IKI_STORY, planFilePath: '/yok/plan.md' }, karar: (o, x) => o.planYanit(x.id, false, 'bekle') });
  const p = olaylar.find((x) => x.tur === 'plan');
  assert.equal(p.plan, IKI_STORY, 'Senaryo 1: plan olayı plan metnini taşır');
  assert.deepEqual(p.ozet, { story: 2, senaryo: 6 }, 'Senaryo 1: plan olayında özet');
  assert.match(akisHtml(durum()), /2 story · 6 senaryo/, 'Senaryo 1: kartta özet satırı görünür');

  // girdide plan yoksa planFilePath dosyasından okunur
  const dosya = join(gecici(), 'plan.md');
  writeFileSync(dosya, IKI_STORY);
  const ikinci = await oturumKos({ R, girdi: { planFilePath: dosya }, karar: (o, x) => o.planYanit(x.id, false, 'bekle') });
  const p2 = ikinci.olaylar.find((x) => x.tur === 'plan');
  assert.equal(p2.plan, IKI_STORY, 'Senaryo 1: plan metni planFilePath dosyasından okunur');
  assert.deepEqual(p2.ozet, { story: 2, senaryo: 6 }, 'Senaryo 1: dosyadan okunan planın özeti');
}

// Senaryo 2: "Planı onayla" → story'ler PLAN.md'ye Kabul onaylı yazılır, Claude'a onay gider, sohbette onay satırı, sağ bölme onaylı
{
  const R = kur();
  const { kayit, olaylar, durum } = await oturumKos({ R, girdi: { plan: IKI_STORY, planFilePath: '/yok' }, karar: (o, x) => o.planYanit(x.id, true) });
  assert.equal(kayit.karar.behavior, 'allow', 'Senaryo 2: Claude\'a onay iletilir');
  const plan = oku(join(R, 'PLAN.md'));
  assert.match(plan, /^- \[ \] 20\. Story 20$/m, 'Senaryo 2: story 20 PLAN.md\'de');
  assert.match(plan, /^- \[ \] 21\. Story 21$/m, 'Senaryo 2: story 21 PLAN.md\'de');
  assert.equal((plan.match(/- Kabul onayı: evet/g) || []).length, 2, 'Senaryo 2: iki story Kabul onaylı');
  const po = olaylar.find((x) => x.tur === 'plan-onay');
  assert.ok(po, 'Senaryo 2: plan-onay olayı çıkar');
  assert.equal(po.story, 2, 'Senaryo 2: plan-onay olayı story sayısını taşır');
  assert.match(akisHtml(durum()), /Plan onaylandı · 2 story yazıldı/, 'Senaryo 2: sohbette onay satırı');
  const ayrinti = epicAyrinti({ plan: parse(plan) }, 8);
  assert.equal(ayrinti.adimlar.length, 2, 'Senaryo 2: sağ bölmede iki story');
  assert.ok(ayrinti.adimlar.every((a) => a.onayli), 'Senaryo 2: sağ bölmede story\'ler onaylı');
}

// Senaryo 3: planda story yok → PLAN değişmez, Claude'a nedeniyle geri çevrilir, sohbette hata satırı
{
  const R = kur();
  const once = oku(join(R, 'PLAN.md'));
  const { kayit, olaylar, durum } = await oturumKos({ R, girdi: { plan: STORYSIZ }, karar: (o, x) => o.planYanit(x.id, true) });
  assert.equal(kayit.karar.behavior, 'deny', 'Senaryo 3: plan Claude\'a geri çevrilir');
  assert.match(kayit.karar.message, /Plan onaylanamadı/, 'Senaryo 3: geri çevirme iletisi');
  assert.match(kayit.karar.message, /planda story yok/, 'Senaryo 3: neden Claude\'a iletilir');
  assert.equal(oku(join(R, 'PLAN.md')), once, 'Senaryo 3: PLAN.md değişmez');
  assert.ok(!olaylar.some((x) => x.tur === 'plan-onay'), 'Senaryo 3: plan-onay olayı yok');
  assert.ok(olaylar.some((x) => x.tur === 'hata' && /planda story yok/.test(x.ileti)), 'Senaryo 3: hata olayı');
  assert.match(akisHtml(durum()), /class="hata"[^>]*>[^<]*planda story yok/, 'Senaryo 3: sohbette hata satırı');
  const r = await planOnayla({ kok: R, mdkKok: KOK, epic: 8, plan: STORYSIZ });
  assert.equal(r.tamam, false, 'Senaryo 3: planOnayla başarısızlığı bildirir');
  assert.match(r.hata, /planda story yok/, 'Senaryo 3: planOnayla nedeni verir');
}

// Senaryo 4: "Yorum yaz" → PLAN değişmez, yorum Claude'a iletilir, plan-onay çağrılmaz
{
  const R = kur();
  const once = oku(join(R, 'PLAN.md'));
  const { kayit, olaylar } = await oturumKos({ R, girdi: { plan: IKI_STORY }, karar: (o, x) => o.planYanit(x.id, false, 'adım 2 eksik') });
  assert.equal(kayit.karar.behavior, 'deny', 'Senaryo 4: yorum geri çevirme olarak gider');
  assert.equal(kayit.karar.message, 'adım 2 eksik', 'Senaryo 4: yorum Claude\'a iletilir');
  assert.equal(oku(join(R, 'PLAN.md')), once, 'Senaryo 4: PLAN.md değişmez');
  assert.ok(!olaylar.some((x) => x.tur === 'plan-onay'), 'Senaryo 4: plan-onay olayı yok');
}

console.log('uygulama-tek-onay: tamam');
