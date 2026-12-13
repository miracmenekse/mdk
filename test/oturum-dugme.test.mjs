// Kapı (adım 379): Oturum düğmesi aşamayı söyler ve ne yapacağını açıklar.
// Senaryo 1: oturumu ve story'si olmayan Analiz Epic'i → "Planla", data-oturum-ac, plan kipi açıklaması.
// Senaryo 2: oturumu olan Analiz Epic'i → "Planlamaya devam et", data-oturum-devam, önceki konuşma sürer.
// Senaryo 3: story'si olan Epic → "Claude'a sor"; oturum varsa data-oturum-devam, yoksa data-oturum-ac.
import assert from 'node:assert/strict';

const mod = await import('../uygulama/ekran/epic.mjs');
const { epicSagHtml, oturumDugmesiHtml } = mod;

// Apostrof kaçışlı da olabilecek metni iki biçimiyle arar.
const varMi = (html, metin) => html.includes(metin) || html.includes(metin.replace(/'/g, '&#39;'));

// <p class="oturum-aciklama"> içeriğini varlık çözerek döndürür.
const aciklamaMetni = (html) => {
  const m = html.match(/<p class="oturum-aciklama">([\s\S]*?)<\/p>/);
  if (!m) return '';
  return m[1]
    .replace(/<[^>]*>/g, '')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .trim();
};

const ANALIZ = { no: '1', ad: 'Epic 1 — Analiz', durum: 'analiz', adimlar: [] };
const STORYLI = { no: '2', ad: 'Epic 2 — Story', durum: 'analiz', adimlar: [{ no: 1, baslik: 'Story 1', bitti: false, senaryolar: [], onayli: false }] };

// Senaryo 1: oturumu ve story'si olmayan Analiz Epic'i.
assert.equal(typeof oturumDugmesiHtml, 'function', 'Senaryo 1: oturumDugmesiHtml dışa açık olmalı');
const s1 = epicSagHtml(ANALIZ, false);
assert.ok(s1.includes('epic-sag'), 'Senaryo 1: epicSagHtml sağ bölmeyi çizer');
assert.ok(varMi(s1, '>Planla<'), 'Senaryo 1: düğme metni "Planla" olmalı');
assert.ok(s1.includes('data-oturum-ac="1"'), 'Senaryo 1: düğme data-oturum-ac taşımalı');
assert.ok(!s1.includes('data-oturum-devam'), 'Senaryo 1: oturum yokken data-oturum-devam olmamalı');
assert.ok(aciklamaMetni(s1).includes("Claude bu Epic'i plan kipinde planlar"), 'Senaryo 1: açıklama plan kipini söylemeli');
const h1 = oturumDugmesiHtml(ANALIZ, false, null);
assert.ok(varMi(h1, '>Planla<'), 'Senaryo 1: yardımcı "Planla" düğmesi üretmeli');
assert.ok(h1.includes('data-oturum-ac="1"'), 'Senaryo 1: yardımcı data-oturum-ac taşımalı');

// Senaryo 1: taslak onay bekliyorsa düğme planı gözden geçirmeye yönlendirir.
const planTaslak = { taslak: { yapi: {} }, onayli: null };
const s1d = epicSagHtml(ANALIZ, false, null, null, '', null, planTaslak);
assert.ok(varMi(s1d, '>Planı gözden geçir<'), 'Senaryo 1: taslak varken düğme metni "Planı gözden geçir" olmalı');
assert.ok(aciklamaMetni(s1d).includes('Plan onay bekliyor, Claude yeniden plan yazmaz'), 'Senaryo 1: taslak açıklaması onay beklediğini söylemeli');
const h1d = oturumDugmesiHtml(ANALIZ, false, planTaslak);
assert.ok(varMi(h1d, '>Planı gözden geçir<'), 'Senaryo 1: yardımcı taslak metnini üretmeli');

// Senaryo 2: oturumu olan Analiz Epic'i.
const s2 = epicSagHtml(ANALIZ, true);
assert.ok(s2.includes('epic-sag'), 'Senaryo 2: epicSagHtml sağ bölmeyi çizer');
assert.ok(varMi(s2, '>Planlamaya devam et<'), 'Senaryo 2: düğme metni "Planlamaya devam et" olmalı');
assert.ok(s2.includes('data-oturum-devam="1"'), 'Senaryo 2: düğme data-oturum-devam taşımalı');
assert.ok(!s2.includes('data-oturum-ac'), 'Senaryo 2: oturum varken data-oturum-ac olmamalı');
assert.ok(aciklamaMetni(s2).toLocaleLowerCase('tr').includes('konuşma'), 'Senaryo 2: açıklama önceki konuşmanın süreceğini söylemeli');
const h2 = oturumDugmesiHtml(ANALIZ, true, null);
assert.ok(varMi(h2, '>Planlamaya devam et<'), 'Senaryo 2: yardımcı "Planlamaya devam et" üretmeli');
assert.ok(h2.includes('data-oturum-devam="1"'), 'Senaryo 2: yardımcı data-oturum-devam taşımalı');

// Senaryo 3: story'leri olan Epic, oturum varsa.
const s3 = epicSagHtml(STORYLI, true);
assert.ok(s3.includes('epic-sag'), 'Senaryo 3: epicSagHtml sağ bölmeyi çizer');
assert.ok(varMi(s3, ">Claude'a sor<"), 'Senaryo 3: düğme metni "Claude\'a sor" olmalı');
assert.ok(s3.includes('data-oturum-devam="1"'), 'Senaryo 3: oturum varken data-oturum-devam taşımalı');
assert.ok(!s3.includes('data-oturum-ac'), 'Senaryo 3: oturum varken data-oturum-ac olmamalı');
assert.ok(aciklamaMetni(s3).includes("Story'ler yazılı, Claude yeniden plan yazmaz, durumu özetler"), 'Senaryo 3: açıklama yeniden plan yazılmayacağını söylemeli');
const h3 = oturumDugmesiHtml(STORYLI, true, null);
assert.ok(varMi(h3, ">Claude'a sor<"), 'Senaryo 3: yardımcı "Claude\'a sor" üretmeli');
assert.ok(h3.includes('data-oturum-devam="1"'), 'Senaryo 3: yardımcı oturumlu düğme taşımalı');

// Senaryo 3: story'leri olan Epic, oturum yoksa.
const s3y = epicSagHtml(STORYLI, false);
assert.ok(varMi(s3y, ">Claude'a sor<"), 'Senaryo 3: oturumsuz story Epic düğmesi "Claude\'a sor" olmalı');
assert.ok(s3y.includes('data-oturum-ac="1"'), 'Senaryo 3: oturum yokken data-oturum-ac taşımalı');
assert.ok(!s3y.includes('data-oturum-devam'), 'Senaryo 3: oturum yokken data-oturum-devam olmamalı');
assert.ok(aciklamaMetni(s3y).includes("Story'ler yazılı, Claude yeniden plan yazmaz, durumu özetler"), 'Senaryo 3: oturumsuz açıklama aynı olmalı');
const h3y = oturumDugmesiHtml(STORYLI, false, null);
assert.ok(varMi(h3y, ">Claude'a sor<"), 'Senaryo 3: yardımcı oturumsuz story düğmesi üretmeli');
assert.ok(h3y.includes('data-oturum-ac="1"'), 'Senaryo 3: yardımcı oturumsuz data-oturum-ac taşımalı');

console.log('oturum-dugme.test ok');
