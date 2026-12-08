// Kapı: PLAN adım 329 — uygulama (panel sunucusu) yazıcıları motordan geçer: commit edilmemiş PLAN satırı kalmaz.
// Olay türleri: Kabul onayı → kabul_onaylandi (varlik story, veri.no); görev modeli / profil → ayar_degisti
// (varlik ayar); pano ekle/durum/taşı/sil → varlik 'pano' olay (veri.id); Epic'e çevirme → varlik 'pano' olay
// (veri.id, veri.epic). Git deposunda her yazım olayla aynı commit'tedir; ağaç temiz kalır.
// Commit konuları: Kabul onayı "adım N: kabul onayı", ayar "ayar: …", pano eskisi gibi "yapılacak: …".
// Motor geçişi reddederse (ör. geçmiş story'ye Kabul onayı) 409 döner, dosya ve günlük değişmez.
import assert from 'node:assert/strict';
import { commit, depo, git, join, oku } from './yardim.mjs';
import { baslat } from '../panel/sunucu.mjs';
import { SERBEST_MODELLER } from '../panel/gorev.mjs';
import { olaylariOku, olayEkle } from '../mdk-olay.mjs';

const PLAN = `Yürütücü: opencode
Görev kod: opencode/deepseek-v4.1-flash-free

## Epic 9 — Sunucu
- Durum: gelistirme

- [ ] 1. Bir
  - Kabul: Verilen a, olunca b, beklenen c
  - Kapı: \`node -e "0"\`
- [x] 2. İki
  - Kabul: Verilen d, olunca e, beklenen f
  - Kapı: \`node -e "0"\`

## Sonraki iyileştirmeler
- bir madde
`;
const PANO = [{ id: 4, baslik: 'Var olan', not: '', durum: 'bekliyor', ts: '2026-01-01T00:00:00.000Z' }];

const olaylar = (R) => olaylariOku(R).olaylar;
const konu = (R) => git(R, 'log', '-1', '--format=%s').stdout.trim();
const dosyalar = (R) => git(R, 'show', '--name-only', '--format=', 'HEAD').stdout.trim().split('\n').filter(Boolean);
const temiz = (R) => git(R, 'status', '--porcelain').stdout.trim() === '';

async function sunucu() {
  const R = depo({ 'PLAN.md': PLAN, 'yapilacaklar.json': JSON.stringify(PANO, null, 2) });
  commit(R, 'ilk');
  const srv = await baslat(R, 0);
  const post = async (yol, govde) => {
    const r = await fetch(`http://127.0.0.1:${srv.port}${yol}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(govde) });
    const text = await r.text();
    return { status: r.status, text };
  };
  return { R, srv, post };
}
const kapat = (srv) => (srv.kapat ? srv.kapat() : srv.close?.());

// Senaryo 1: Kabul onayı → PLAN.md değişikliği ve kabul_onaylandi olayı aynı commit'te, ağaç temiz.
{
  const { R, srv, post } = await sunucu();
  try {
    const r = await post('/api/kabul-onay', { adim: 1 });
    assert.equal(r.status, 200, 'Senaryo 1: 200\n' + r.text);
    assert.match(oku(join(R, 'PLAN.md')), /- Kabul onayı: evet/, 'Senaryo 1: PLAN\'a onay yazılmalı');
    assert.equal(konu(R), 'adım 1: kabul onayı', 'Senaryo 1: commit konusu');
    assert.ok(dosyalar(R).includes('PLAN.md') && dosyalar(R).includes('.mdk/olaylar.jsonl'), 'Senaryo 1: PLAN ve günlük aynı commit\'te: ' + dosyalar(R));
    assert.equal(olaylar(R).filter((o) => o.tur === 'kabul_onaylandi' && Number(o.veri?.no) === 1).length, 1, 'Senaryo 1: kabul_onaylandi olayı');
    assert.ok(temiz(R), 'Senaryo 1: ağaç temiz (commit edilmemiş PLAN satırı kalmamalı)');
  } finally { kapat(srv); }
}

// Senaryo 2: görev modeli ya da profil değişir → ayar_degisti olayıyla commit.
{
  const { R, srv, post } = await sunucu();
  try {
    const yeniModel = SERBEST_MODELLER.find((m) => m !== 'opencode/deepseek-v4.1-flash-free');
    let r = await post('/api/gorev-model', { gorev: 'kod', sira: 0, model: yeniModel });
    assert.equal(r.status, 200, 'Senaryo 2: görev modeli 200\n' + r.text);
    assert.match(konu(R), /^ayar: /, 'Senaryo 2: görev modeli commit konusu "ayar: …": ' + konu(R));
    assert.ok(dosyalar(R).includes('PLAN.md') && dosyalar(R).includes('.mdk/olaylar.jsonl'), 'Senaryo 2: PLAN ve günlük aynı commit\'te');
    assert.equal(olaylar(R).filter((o) => o.tur === 'ayar_degisti').length, 1, 'Senaryo 2: ayar_degisti olayı');
    assert.ok(temiz(R), 'Senaryo 2: görev modelinden sonra ağaç temiz');

    r = await post('/api/profil', { ad: 'go' });
    assert.equal(r.status, 200, 'Senaryo 2: profil 200\n' + r.text);
    assert.match(konu(R), /^ayar: /, 'Senaryo 2: profil commit konusu "ayar: …"');
    assert.equal(olaylar(R).filter((o) => o.tur === 'ayar_degisti').length, 2, 'Senaryo 2: profil için ikinci ayar_degisti olayı');
    assert.ok(temiz(R), 'Senaryo 2: profilden sonra ağaç temiz');
  } finally { kapat(srv); }
}

// Senaryo 3: pano maddesi eklenir ve Epic'e çevrilir → olay yazılır, konu "yapılacak: …".
{
  const { R, srv, post } = await sunucu();
  try {
    let r = await post('/api/yapilacak', { islem: 'ekle', baslik: 'Yeni madde' });
    assert.equal(r.status, 200, 'Senaryo 3: ekle 200\n' + r.text);
    const id = JSON.parse(r.text).liste.at(-1).id;
    assert.equal(konu(R), `yapılacak: ekle #${id}`, 'Senaryo 3: ekle konusu korunmalı');
    assert.ok(dosyalar(R).includes('.mdk/olaylar.jsonl'), 'Senaryo 3: günlük ekle commit\'inde');
    assert.ok(olaylar(R).some((o) => o.varlik === 'pano' && Number(o.veri?.id) === id && o.aktor !== 'goc'), 'Senaryo 3: yeni madde için pano olayı');
    assert.ok(temiz(R), 'Senaryo 3: eklemeden sonra ağaç temiz');

    r = await post('/api/yapilacak-epic', { id });
    assert.equal(r.status, 200, 'Senaryo 3: Epic\'e çevirme 200\n' + r.text);
    const epic = JSON.parse(r.text).epic;
    assert.equal(konu(R), `yapılacak: epic #${id}`, 'Senaryo 3: Epic\'e çevirme konusu korunmalı');
    assert.ok(dosyalar(R).includes('.mdk/olaylar.jsonl'), 'Senaryo 3: günlük Epic\'e çevirme commit\'inde');
    assert.ok(olaylar(R).some((o) => o.varlik === 'pano' && Number(o.veri?.id) === id && Number(o.veri?.epic) === epic), 'Senaryo 3: pano maddesi Epic\'e bağlandı olayı (veri.epic)');
    assert.ok(temiz(R), 'Senaryo 3: Epic\'e çevirmeden sonra ağaç temiz');
  } finally { kapat(srv); }
}

// Senaryo 4: motor reddeder (geçmiş story'ye Kabul onayı) → 409, PLAN.md ve günlük değişmez.
{
  const { R, srv, post } = await sunucu();
  try {
    // story 2'yi olay günlüğünde "geçti" yap
    const ek = (tur, varlik, veri) => olayEkle(R, { tur, varlik, veri, aktor: 'goc', anahtar: `t:${tur}:${JSON.stringify(veri)}` });
    await ek('epic_acildi', 'epic', { no: 9, storyler: [1, 2], pano: null });
    await ek('story_basladi', 'story', { no: 2 });
    await ek('story_gecti', 'story', { no: 2 });
    commit(R, 'günlük');
    const planOnce = oku(join(R, 'PLAN.md'));
    const gunlukOnce = oku(join(R, '.mdk', 'olaylar.jsonl'));
    const r = await post('/api/kabul-onay', { adim: 2 });
    assert.equal(r.status, 409, 'Senaryo 4: geçmiş story\'ye Kabul onayı 409 olmalı\n' + r.text);
    assert.equal(oku(join(R, 'PLAN.md')), planOnce, 'Senaryo 4: PLAN.md değişmemeli');
    assert.equal(oku(join(R, '.mdk', 'olaylar.jsonl')), gunlukOnce, 'Senaryo 4: günlük değişmemeli');
    assert.ok(temiz(R), 'Senaryo 4: ağaç temiz');
  } finally { kapat(srv); }
}

console.log('sunucu-motor ok');
process.exit(0);
