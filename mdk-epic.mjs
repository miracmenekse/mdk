// Epic akışı: PLAN.md üzerinde Epic bloklarını okur/yazar.
// Kullanım:
//   node mdk-epic.mjs ac "<ad>" <is-dosyası>
//   node mdk-epic.mjs tartis <no> [--persona …] [--neden …]
//   node mdk-epic.mjs karar <no> onay
//   node mdk-epic.mjs gelistir <no>
//   node mdk-epic.mjs plan-gonder <no> <plan-dosyası>   (339: doğrular, Epic onay bekler; story yazmaz)
//   node mdk-epic.mjs plan-onay <no> [plan-dosyası]     (dosya yoksa gönderilmiş planı onaylar)
//   node mdk-epic.mjs figma <no> <url>
//   node mdk-epic.mjs etki <no> <yol>
//   node mdk-epic.mjs ana <no> <ad>
//   node mdk-epic.mjs durum [no]

import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse, epicDurum } from './panel/plan.mjs';
import { anaOku, anaBul } from './mdk-ana.mjs';
import { tumPlanMetni } from './mdk-arsiv.mjs';
import { planStoryleri, hazirCozumBolumu, planiUygula, numaraKaydir, kapiKomutlari } from './mdk-plan-onay.mjs';
import { ongoruOku, seviye, ongoruSatiri, bolumMetni, ORNEK_BOLUM } from './mdk-sadelik.mjs';
import { denetle } from './mdk-bekci.mjs';
import { ilklendir, uygula } from './mdk-motor.mjs';
import { epicIptal } from './mdk-iptal.mjs';
import { indirge, gecisDenetle } from './mdk-fsm.mjs';
import { olaylariOku } from './mdk-olay.mjs';
import { createHash, randomUUID } from 'node:crypto';

const betikDizini = dirname(fileURLToPath(import.meta.url));

function hata(mesaj) {
  process.stderr.write(`${mesaj}\n`);
  process.exit(1);
}

function kullanim(mesaj) {
  process.stderr.write(`${mesaj}\n`);
  process.exit(2);
}

// İş dosyasında "## Hazır çözüm" (2–3 # düzeyi, büyük/küçük harf duyarsız) bölümü dolu mu?
// Bölüm, bir sonraki # başlığında ya da dosya sonunda biter; yalnız boşluk dolu sayılmaz.
function hazirCozumDolu(metin) {
  if (metin === null) return false;
  const k = metin.toLocaleLowerCase('tr');
  const m = /^#{2,3}[ \t]+hazır çözüm[ \t\r]*$/m.exec(k);
  if (!m) return false;
  const govde = k.slice(m.index + m[0].length);
  const sonra = govde.search(/^#/m);
  const bolum = sonra === -1 ? govde : govde.slice(0, sonra);
  return /\S/.test(bolum);
}

// is.md'ye Hazır çözüm gövdesini yazar: varsa boş başlığın altına, yoksa dosya sonuna bölüm olarak ekler.
function hazirCozumYaz(isIcerik, govde) {
  const metin = isIcerik ?? '';
  const satirlar = metin.split(/\r?\n/);
  const i = satirlar.findIndex((s) => /^#{2,3}[ \t]+hazır çözüm[ \t\r]*$/.test(s.toLocaleLowerCase('tr')));
  if (i >= 0) {
    satirlar.splice(i + 1, 0, '', ...govde.split('\n'));
    return satirlar.join('\n');
  }
  const taban = metin.trimEnd();
  return (taban ? taban + '\n\n' : '') + `## Hazır çözüm\n${govde}\n`;
}

// is.md'de varsa eski `## Sadelik öngörüsü` bölümünü atıp bölümü dosya sonuna yazar.
function sadelikYaz(isIcerik, bolum) {
  const metin = isIcerik ?? '';
  const satirlar = metin.split(/\r?\n/);
  const i = satirlar.findIndex((s) => /^#{2,3}[ \t]+sadelik öngörüsü[ \t\r]*$/.test(s.toLocaleLowerCase('tr')));
  let taban = metin.trimEnd();
  if (i >= 0) {
    let son = satirlar.length;
    for (let j = i + 1; j < satirlar.length; j++) {
      if (/^#/.test(satirlar[j])) { son = j; break; }
    }
    taban = [...satirlar.slice(0, i), ...satirlar.slice(son)].join('\n').trimEnd();
  }
  return (taban ? taban + '\n\n' : '') + bolum;
}

function gitDeposuMu(dir) {
  const r = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: dir, encoding: 'utf8' });
  return r.status === 0;
}

function commitEt(no, komut) {
  if (!gitDeposuMu(process.cwd())) return;
  // epic/<no> klasörü yoksa git add tümden düşer; yalnız var olan yolları ekle
  const yollar = ['PLAN.md', `epic/${no}`].filter((y) => existsSync(join(process.cwd(), y)));
  spawnSync('git', ['add', ...yollar], { cwd: process.cwd(), encoding: 'utf8' });
  spawnSync('git', ['commit', '-qm', `epic ${no}: ${komut}`], { cwd: process.cwd(), encoding: 'utf8' });
}

// Motor denetimi: önce göç yapar (eski proje ya da PLAN'a elle eklenen Epic/story; anahtarlı, tekrar güvenli);
// geçişi reddederse çıkar. Bu adım PLAN.md'ye dokunmaz; yazım olayYaz'da yapılır.
async function motorHazir(olay) {
  const kok = process.cwd();
  const gunluk = join(kok, '.mdk', 'olaylar.jsonl');
  const onceki = existsSync(gunluk) ? readFileSync(gunluk) : null;
  await ilklendir(kok);
  const denetim = gecisDenetle(indirge(olaylariOku(kok).olaylar), olay);
  // Denetim yan etkisizdir: göçle eklenenler geri alınır (komut sonra başarısız olursa ağaç kirlenmesin);
  // gerçek göç olayYaz'da, yazımla aynı commit'te yapılır.
  if (onceki === null) rmSync(gunluk, { force: true });
  else writeFileSync(gunluk, onceki);
  if (!denetim.ok) hata(denetim.neden);
}

// PLAN metnini yazar ve olayı günlüğe ekler; PLAN.md, epic/<no> ve günlük tek commit'te "epic <no>: <komut>".
async function olayYaz(no, komut, olay, plan) {
  const kok = process.cwd();
  try {
    await ilklendir(kok); // yeni PLAN yazılmadan önce: komutun kendi değişikliği göç sayılmasın
    writeFileSync('PLAN.md', plan);
    const ekYollar = ['PLAN.md', `epic/${no}`].filter((y) => existsSync(join(kok, y)));
    await uygula(kok, olay, { mesaj: `epic ${no}: ${komut}`, ekYollar });
  } catch (e) {
    hata(e.message);
  }
}

// Her olay için benzersiz anahtar: aynı komutun yeniden koşması sessizce yutulmasın.
const olayKimligi = (tur, no) => `${tur}:${no}:${randomUUID()}`;

function tartismaDurum(no) {
  try {
    const j = JSON.parse(readFileSync(join('epic', String(no), 'tartisma.json'), 'utf8'));
    return j && typeof j === 'object' ? j.durum : null;
  } catch {
    return null;
  }
}

function findEpicHeadingIndex(lines, no) {
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^##\s+(?:Epic|Faz)\s+(\S+)/);
    if (m && m[1] === String(no)) return i;
  }
  return -1;
}

const ALAN_RE = /^\s*-\s+(Durum|Tartışma|Etki|Figma|Onay|Ana):/;

function setField(text, no, field, value) {
  const lines = String(text).split(/\r?\n/);
  const idx = findEpicHeadingIndex(lines, no);
  if (idx < 0) throw new Error('Epic yok');
  let end = lines.length;
  for (let i = idx + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) { end = i; break; }
  }
  let fieldIdx = -1;
  for (let i = idx + 1; i < end; i++) {
    if (new RegExp(`^\\s*-\\s+${field}:`).test(lines[i])) { fieldIdx = i; break; }
  }
  const yeniSatir = `- ${field}: ${value}`;
  if (fieldIdx !== -1) {
    lines[fieldIdx] = yeniSatir;
  } else {
    let lastField = idx;
    for (let i = idx + 1; i < end; i++) {
      if (ALAN_RE.test(lines[i])) lastField = i;
      else if (lines[i].trim() === '') continue;
      else break;
    }
    lines.splice(lastField + 1, 0, yeniSatir);
  }
  return lines.join('\n');
}

const argv = process.argv.slice(2);
if (argv.length === 0) kullanim('komut eksik');
const komut = argv[0];

if (komut === 'ac') {
  if (argv.length !== 3) kullanim('kullanım: mdk-epic.mjs ac "<ad>" <is-dosyası>');
  const ad = String(argv[1] ?? '').replace(/\s+/g, ' ').trim();
  const isDosyasi = argv[2];
  if (!ad) kullanim('ad eksik');
  let isIcerik;
  try { isIcerik = readFileSync(isDosyasi); } catch (e) { hata(`is dosyası okunamadı: ${isDosyasi}`); }
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }

  // Numara arşivdeki Epic'lerden de devam eder; yazma yalnız PLAN.md metniyle yapılır
  let tumu = plan;
  try { tumu = tumPlanMetni('.'); } catch (e) { tumu = plan; }
  const parsed = parse(tumu);
  let maxNo = 0;
  for (const k of parsed.kategoriler) {
    if (k.no && /^\d+$/.test(k.no)) {
      const n = Number(k.no);
      if (n > maxNo) maxNo = n;
    }
  }
  const no = maxNo + 1;

  const lines = plan.split(/\r?\n/);
  const sonrakiIdx = lines.findIndex((l) => /^##\s+Sonraki iyileştirmeler\s*$/.test(l.trim()));
  let yeniPlan;
  if (sonrakiIdx !== -1) {
    lines.splice(sonrakiIdx, 0, `## Epic ${no} — ${ad}`, `- Durum: analiz`, '');
    yeniPlan = lines.join('\n');
  } else {
    yeniPlan = plan;
    if (!yeniPlan.endsWith('\n')) yeniPlan += '\n';
    yeniPlan += `\n## Epic ${no} — ${ad}\n- Durum: analiz\n\n`;
  }

  const olay = { tur: 'epic_acildi', varlik: 'epic', veri: { no, storyler: [], pano: null }, aktor: 'kod', anahtar: olayKimligi('epic_acildi', no) };
  await motorHazir(olay);
  try {
    mkdirSync(join('epic', String(no)), { recursive: true });
    writeFileSync(join('epic', String(no), 'is.md'), isIcerik);
  } catch (e) {
    hata(`yazma hatası: ${e.message}`);
  }
  await olayYaz(no, 'ac', olay, yeniPlan);
  process.stdout.write(`${no}\n`);
  process.exit(0);
} else if (komut === 'tartis') {
  if (argv.length < 2) kullanim('kullanım: mdk-epic.mjs tartis <no> [--persona …] [--neden …]');
  const no = argv[1];
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }
  const parsed = parse(plan);
  const kat = parsed.kategoriler.find((k) => k.no === no);
  if (!kat) hata('Epic yok');
  if (epicDurum(kat) !== 'analiz') hata('Epic analiz durumunda değil');
  if (tartismaDurum(no) === 'suruyor') hata('tartışma sürüyor; bitmeden yeniden tartışma başlatılamaz');

  const olay = { tur: 'tartisma_basladi', varlik: 'epic', veri: { no: Number(no) }, aktor: 'kod', anahtar: olayKimligi('tartisma_basladi', no) };
  await motorHazir(olay);

  // Yeniden tartışma: önceki dosyayı ilk boş tartisma-N.json adına sakla.
  const tartismaYolu = join('epic', String(no), 'tartisma.json');
  if (existsSync(tartismaYolu)) {
    let n = 1;
    while (existsSync(join('epic', String(no), `tartisma-${n}.json`))) n++;
    try { renameSync(tartismaYolu, join('epic', String(no), `tartisma-${n}.json`)); } catch (e) { hata(`tartışma saklanamadı: ${e.message}`); }
  }

  const extra = argv.slice(2);
  const betik = process.env.MDK_EPIC_TARTIS || join(betikDizini, 'epic-tartis.mjs');
  const r = spawnSync(process.execPath, [betik, no, ...extra], { cwd: process.cwd(), env: process.env, encoding: 'utf8' });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  const code = r.status === null ? 1 : r.status;
  if (code !== 0) process.exit(code);

  let yeni;
  try {
    const plan2 = readFileSync('PLAN.md', 'utf8');
    yeni = setField(plan2, no, 'Tartışma', `epic/${no}`);
  } catch (e) {
    hata(e.message);
  }
  await olayYaz(no, 'tartis', olay, yeni);
  process.exit(0);
} else if (komut === 'karar') {
  if (argv.length !== 3 || argv[2] !== 'onay') kullanim('kullanım: mdk-epic.mjs karar <no> onay');
  const no = argv[1];
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }
  const parsed = parse(plan);
  const kat = parsed.kategoriler.find((k) => k.no === no);
  if (!kat) hata('Epic yok');
  if (!kat.tartisma) hata('tartışma yok');
  if (tartismaDurum(no) !== 'bitti') hata('tartışma bitti değil');

  const olay = { tur: 'karar_verildi', varlik: 'epic', veri: { no: Number(no) }, aktor: 'kod', anahtar: olayKimligi('karar_verildi', no) };
  await motorHazir(olay);
  let yeni;
  try {
    yeni = setField(plan, no, 'Onay', 'evet');
  } catch (e) {
    hata(e.message);
  }
  await olayYaz(no, 'karar', olay, yeni);
  process.exit(0);
} else if (komut === 'gelistir') {
  if (argv.length !== 2) kullanim('kullanım: mdk-epic.mjs gelistir <no>');
  const no = argv[1];
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }
  const parsed = parse(plan);
  const kat = parsed.kategoriler.find((k) => k.no === no);
  if (!kat) hata('Epic yok');
  if (!kat.adimlar || kat.adimlar.length === 0) hata('Epic\'te adım yok');
  if (kat.tartisma && !kat.onay) hata('onay yok');
  let isIcerik = null;
  try { isIcerik = readFileSync(join('epic', String(no), 'is.md'), 'utf8'); } catch (e) { isIcerik = null; }
  if (!hazirCozumDolu(isIcerik)) {
    hata(`epic/${no}/is.md içinde dolu bir "## Hazır çözüm" bölümü yok: ne arandı, ne bulundu, neden yetmedi yaz`);
  }

  const olay = { tur: 'gelistirmeye_gecildi', varlik: 'epic', veri: { no: Number(no) }, aktor: 'kod', anahtar: olayKimligi('gelistirmeye_gecildi', no) };
  await motorHazir(olay);
  let yeni;
  try {
    yeni = plan; // Durum izdüşümle yazılır
  } catch (e) {
    hata(e.message);
  }
  await olayYaz(no, 'gelistir', olay, yeni);
  process.exit(0);
} else if (komut === 'plan-gonder' || komut === 'plan-onay') {
  // plan-gonder <no> <dosya> (339): plan doğrulanır, epic/<no>/plan-gonderilen.md'ye yazılır, plan_gonderildi olayı;
  //   Epic onay bekler, story'ler PLAN'a yazılmaz.
  // plan-onay <no> [dosya]: dosya yoksa gönderilmiş plan onaylanır (özeti olaydakiyle aynı olmalı); story'ler yazılır.
  const gonder = komut === 'plan-gonder';
  if (gonder ? argv.length !== 3 : argv.length < 2 || argv.length > 3) kullanim(gonder ? 'kullanım: mdk-epic.mjs plan-gonder <no> <plan-dosyası>' : 'kullanım: mdk-epic.mjs plan-onay <no> [plan-dosyası]');
  const no = argv[1];
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }
  const parsed = parse(plan);
  const kat = parsed.kategoriler.find((k) => k.no === no);
  if (!kat) hata('Epic yok');
  if (gonder && kat.tartisma && !kat.onay) hata('tartışma sonucu onaylanmadı; plan gönderilemez');
  if (gonder && tartismaDurum(no) === 'suruyor') hata('tartışma sürüyor; bitmeden plan gönderilemez');
  const gonderilenYol = join('epic', String(no), 'plan-gonderilen.md');
  const ozetAl = (t) => createHash('sha256').update(t).digest('hex');
  let planMetni;
  if (argv[2]) {
    try { planMetni = readFileSync(argv[2], 'utf8'); } catch (e) { hata(`plan okunamadı: ${argv[2]}`); }
  } else {
    // gönderilmiş planın onayı: olaydaki özet dosyayla aynı olmalı
    let epicDurumu = null;
    try { const ep = indirge(olaylariOku(process.cwd()).olaylar).epicler; epicDurumu = Array.isArray(ep) ? ep.find((x) => x.no === Number(no)) : ep[Number(no)]; } catch {}
    if (!epicDurumu?.planOzet) hata(`epic ${no}: gönderilmiş plan yok; planı mdk_plan_gonder ile gönder`);
    try { planMetni = readFileSync(gonderilenYol, 'utf8'); } catch (e) { hata(`gönderilmiş plan okunamadı: ${gonderilenYol}; planı yeniden gönder`); }
    if (ozetAl(planMetni) !== epicDurumu.planOzet) hata(`epic ${no}: gönderilmiş plan gönderimden sonra değişmiş (özet farklı); planı yeniden gönder (mdk_plan_gonder)`);
  }
  const gonderilen = planMetni;
  if (planStoryleri(planMetni).length === 0) hata('planda story yok');

  // Numara yalnız PLAN.md'de değil arşivde de yeniden kullanılmasın; çakışan numaralar kaydırılır
  let tumu = plan;
  try { tumu = tumPlanMetni('.'); } catch (e) { tumu = plan; }
  let enBuyuk = 0;
  for (const m of tumu.matchAll(/^- \[[ xX]\] (\d+)\./gm)) enBuyuk = Math.max(enBuyuk, Number(m[1]));
  const kaydir = numaraKaydir(planMetni, enBuyuk);
  planMetni = kaydir.metin;
  if (kaydir.esleme.length && !gonder) {
    process.stdout.write(`numara çakıştı, kaydırıldı (eski → yeni):\n${kaydir.esleme.map((e) => `  ${e.eski} → ${e.yeni}`).join('\n')}\n`);
  }
  const storyler = planStoryleri(planMetni);
  for (const s of storyler) {
    if (!s.kabul) hata(`story ${s.no}: Kabul eksik`);
    if (!s.kapi) hata(`story ${s.no}: Kapı eksik`);
    if (kapiKomutlari(s.blok).length === 0) hata(`story ${s.no}: Kapı komutu ters tırnak içinde olmalı`);
  }

  let isIcerik = null;
  try { isIcerik = readFileSync(join('epic', String(no), 'is.md'), 'utf8'); } catch (e) { isIcerik = null; }
  const isDolu = hazirCozumDolu(isIcerik);
  const planBolum = hazirCozumBolumu(planMetni);
  if (!isDolu && !planBolum) {
    hata('Hazır çözüm yok: is.md\'ye ya da plana "## Hazır çözüm" bölümü yaz');
  }

  // Sadelik öngörüsü: yüksek seviyede sadeleştirme önerisi zorunlu
  const ornekIleti = `Biçim örneği:\n${ORNEK_BOLUM}`;
  const ongoru = ongoruOku(planMetni);
  if (ongoru === null) hata(`Plana "## Sadelik öngörüsü" bölümü yaz. ${ornekIleti}`);
  if (ongoru.hata) hata(`${ongoru.hata}. ${ornekIleti}`);
  if (seviye(ongoru).genel === 'yuksek' && !ongoru.sadelestirme) {
    hata(`Sadelik öngörüsü yüksek; "- Sadeleştirme: …" satırı eksik ya da boş (sadeleştirme önerisi yaz). ${ornekIleti}`);
  }

  if (gonder) {
    const olay = { tur: 'plan_gonderildi', varlik: 'epic', veri: { no: Number(no), ozet: ozetAl(gonderilen) }, aktor: 'yz', anahtar: olayKimligi('plan_gonderildi', no) };
    await motorHazir(olay);
    try {
      mkdirSync(join('epic', String(no)), { recursive: true });
      writeFileSync(gonderilenYol, gonderilen);
    } catch (e) { hata(`yazma hatası: ${e.message}`); }
    await olayYaz(no, 'plan gönderildi', olay, plan);
    process.stdout.write(`plan gönderildi: ${storyler.length} story; Epic ${no} onay bekliyor (uygulamada "Planı onayla")\n`);
    process.exit(0);
  }

  let yeniIs = null;
  if (!isDolu) yeniIs = hazirCozumYaz(isIcerik, planBolum);
  yeniIs = sadelikYaz(yeniIs ?? isIcerik, bolumMetni(ongoru));

  const olay = {
    tur: 'plan_onaylandi',
    varlik: 'epic',
    veri: { no: Number(no), storyler: storyler.map((s) => s.no) },
    aktor: 'kod',
    anahtar: olayKimligi('plan_onaylandi', no),
  };
  await motorHazir(olay);
  let yeni;
  try {
    yeni = planiUygula(plan, no, storyler);
    if (kat.tartisma) yeni = setField(yeni, no, 'Onay', 'evet');
  } catch (e) {
    hata(e.message);
  }
  try {
    mkdirSync(join('epic', String(no)), { recursive: true });
    writeFileSync(join('epic', String(no), 'is.md'), yeniIs);
    writeFileSync(join('epic', String(no), 'plan.md'), planMetni);
    rmSync(gonderilenYol, { force: true }); // onaylanan gönderim plan.md'ye geçti
  } catch (e) {
    hata(`yazma hatası: ${e.message}`);
  }
  await olayYaz(no, 'plan onayı', olay, yeni);
  process.stdout.write(`${storyler.length} story yazıldı\n${ongoruSatiri(ongoru)}\n`);
  process.exit(0);
} else if (komut === 'figma') {
  if (argv.length !== 3) kullanim('kullanım: mdk-epic.mjs figma <no> <url>');
  const no = argv[1];
  const url = argv[2];
  if (!/^https:\/\/(www\.)?figma\.com\//.test(url)) hata('geçersiz figma url');
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }
  const parsed = parse(plan);
  const kat = parsed.kategoriler.find((k) => k.no === no);
  if (!kat) hata('Epic yok');

  const olay = { tur: 'figma_eklendi', varlik: 'epic', veri: { no: Number(no), url }, aktor: 'kod', anahtar: olayKimligi('figma_eklendi', no) };
  await motorHazir(olay);
  let yeni;
  try {
    yeni = setField(plan, no, 'Figma', url);
  } catch (e) {
    hata(e.message);
  }
  await olayYaz(no, 'figma', olay, yeni);
  process.exit(0);
} else if (komut === 'etki') {
  if (argv.length !== 3) kullanim('kullanım: mdk-epic.mjs etki <no> <yol>');
  const no = argv[1];
  const yol = argv[2];
  if (!/^etki\/[^/]+\.html$/.test(yol)) hata('geçersiz etki yolu');
  if (!existsSync(yol)) hata('etki dosyası yok');
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }
  const parsed = parse(plan);
  const kat = parsed.kategoriler.find((k) => k.no === no);
  if (!kat) hata('Epic yok');

  const olay = { tur: 'etki_eklendi', varlik: 'epic', veri: { no: Number(no), yol }, aktor: 'kod', anahtar: olayKimligi('etki_eklendi', no) };
  await motorHazir(olay);
  let yeni;
  try {
    yeni = setField(plan, no, 'Etki', yol);
  } catch (e) {
    hata(e.message);
  }
  await olayYaz(no, 'etki', olay, yeni);
  process.exit(0);
} else if (komut === 'ana') {
  if (argv.length !== 3) kullanim('kullanım: mdk-epic.mjs ana <no> <ad>');
  const no = argv[1];
  const ad = argv[2];
  if (!anaBul(anaOku(), ad)) hata(`tanınmayan ana yürütücü: ${ad}`);
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }
  const parsed = parse(plan);
  const kat = parsed.kategoriler.find((k) => k.no === no);
  if (!kat) hata('Epic yok');

  try {
    const yeni = setField(plan, no, 'Ana', ad);
    writeFileSync('PLAN.md', yeni);
  } catch (e) {
    hata(e.message);
  }
  commitEt(no, 'ana');
  process.exit(0);
} else if (komut === 'iptal') {
  if (argv.length !== 2) kullanim('kullanım: mdk-epic.mjs iptal <no>');
  const sonuc = await epicIptal(process.cwd(), argv[1]);
  if (!sonuc || sonuc.ok === false) hata(sonuc?.neden || 'Epic iptal edilemedi');
  process.stdout.write(`Epic ${argv[1]} iptal edildi\n`);
  process.exit(0);
} else if (komut === 'durum') {
  if (argv.length > 2) kullanim('kullanım: mdk-epic.mjs durum [no]');
  let plan;
  try { plan = readFileSync('PLAN.md', 'utf8'); } catch (e) { hata('PLAN.md okunamadı'); }
  const parsed = parse(plan);
  const hedefNo = argv[1];
  let epics;
  if (hedefNo) {
    const kat = parsed.kategoriler.find((k) => k.no === hedefNo);
    if (!kat) hata('Epic yok');
    epics = [kat];
  } else {
    epics = parsed.kategoriler.filter((k) => k.no !== null && epicDurum(k) !== 'tamamlandi');
  }
  const satirlar = [];
  for (const kat of epics) {
    const no = kat.no;
    const statu = epicDurum(kat);
    let hamle;
    if (statu === 'tamamlandi') {
      hamle = 'tamamlandı';
    } else if (statu === 'tasarim') {
      hamle = "story'leri yaz, sonra gelistir";
    } else if (statu === 'gelistirme') {
      const acik = (kat.adimlar || []).find((a) => !a.bitti);
      hamle = `story koştur (${acik ? acik.no : '?'})`;
    } else {
      const td = kat.tartisma ? tartismaDurum(no) : null;
      if (kat.tartisma && td === 'bitti' && !kat.onay) {
        hamle = 'kullanıcı onayı bekleniyor';
      } else {
        hamle = 'story yaz ya da tartis';
      }
    }
    satirlar.push(`Epic ${no} · ${statu} · sıradaki: ${hamle}`);
  }
  const bak = denetle(process.cwd());
  const bulgu = bak.farklar.length + bak.ihlaller.length + bak.sahipsiz.length;
  let cikti = satirlar.length ? satirlar.join('\n') + '\n' : '';
  if (bulgu > 0) cikti += `bekçi: ${bulgu} bulgu (node mdk-bekci.mjs)\n`;
  process.stdout.write(cikti);
  process.exit(0);
} else {
  kullanim(`bilinmeyen komut: ${komut}`);
}
