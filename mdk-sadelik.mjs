// Sadelik öngörüsü ve Epic sonu sadelik raporu: öngörüyü okur, gerçek kodu ölçüp karşılaştırır.
// İçe aktarımda yan etki yok.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parse } from './panel/plan.mjs';

const ETIKET = { dusuk: 'düşük', orta: 'orta', yuksek: 'yüksek' };

export const ORNEK_BOLUM = [
  '## Sadelik öngörüsü',
  '- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 0, durum 0 (adlar: …)',
  '- Kod: dosya 2, satır ~120, yeni dosya 0, yeni bağımlılık 0',
  '- Sadeleştirme: … (yüksek seviyede zorunlu)',
].join('\n');

// Bölüm gövdesinden `ad N` parçalarını virgüllerle ayırıp eşler; eşleşmeyen anahtar null kalır.
function parcalar(satir, anahtarlar) {
  const sonuc = {};
  for (const parca of satir.split(',')) {
    const s = parca.trim().toLocaleLowerCase('tr');
    for (const [ad, re] of anahtarlar) {
      const m = s.match(re);
      if (m && sonuc[ad] === undefined) sonuc[ad] = Number(m[1]);
    }
  }
  return sonuc;
}

const KULLANICI_ANAHTAR = [
  ['ekran', /^ekran (\d+)/],
  ['dugme', /^düğme\/karar (\d+)/],
  ['terim', /^terim (\d+)/],
  ['durum', /^durum (\d+)/],
];
const KOD_ANAHTAR = [
  ['yeniDosya', /^yeni dosya (\d+)/],
  ['bagimlilik', /^yeni bağımlılık (\d+)/],
  ['dosya', /^dosya (\d+)/],
  ['satir', /^satır ~?(\d+)/],
];

export function ongoruOku(metin) {
  const satirlar = String(metin ?? '').split(/\r?\n/);
  const i = satirlar.findIndex((s) => /^#{2,3}[ \t]+sadelik öngörüsü[ \t\r]*$/.test(s.toLocaleLowerCase('tr')));
  if (i < 0) return null;
  let son = satirlar.length;
  for (let j = i + 1; j < satirlar.length; j++) {
    if (/^#/.test(satirlar[j])) { son = j; break; }
  }
  const govdeSatirlari = satirlar.slice(i + 1, son).filter((s) => s.trim());
  const govde = govdeSatirlari.join('\n');
  const bul = (on) => govdeSatirlari.find((s) => s.trim().toLocaleLowerCase('tr').startsWith(on));
  const kulSatir = bul('- kullanıcıya yeni:');
  const kodSatir = bul('- kod:');
  const sadeSatir = bul('- sadeleştirme:');
  const sadelestirme = sadeSatir ? sadeSatir.slice(sadeSatir.indexOf(':') + 1).trim() || null : null;
  if (!kulSatir || !kodSatir) {
    return { hata: 'Sadelik öngörüsü bölümünde "- Kullanıcıya yeni:" ve "- Kod:" satırları olmalı' };
  }
  const kullanici = parcalar(kulSatir.slice(kulSatir.indexOf(':') + 1), KULLANICI_ANAHTAR);
  const kod = parcalar(kodSatir.slice(kodSatir.indexOf(':') + 1), KOD_ANAHTAR);
  const eksik = [...KULLANICI_ANAHTAR.map(([a]) => a).filter((a) => kullanici[a] === undefined).map((a) => `kullanıcıya yeni: ${a}`),
    ...KOD_ANAHTAR.map(([a]) => a).filter((a) => kod[a] === undefined).map((a) => `kod: ${a}`)];
  if (eksik.length) return { hata: `Sadelik öngörüsü sayısı okunamadı (${eksik.join(', ')})` };
  const sayi = (o, a) => o[a] ?? 0;
  return {
    kullanici: { ekran: sayi(kullanici, 'ekran'), dugme: sayi(kullanici, 'dugme'), terim: sayi(kullanici, 'terim'), durum: sayi(kullanici, 'durum') },
    kod: { dosya: kod.dosya, satir: kod.satir, yeniDosya: kod.yeniDosya, bagimlilik: kod.bagimlilik },
    sadelestirme,
    govde,
  };
}

export function seviye({ kullanici, kod }) {
  const toplam = kullanici.ekran + kullanici.dugme + kullanici.terim + kullanici.durum;
  const kulSev = toplam <= 2 ? 'dusuk' : toplam <= 5 ? 'orta' : 'yuksek';
  let kodSev = 'yuksek';
  if (kod.satir <= 300 && kod.bagimlilik === 0 && kod.yeniDosya <= 2) kodSev = 'dusuk';
  else if (kod.satir <= 800 && kod.bagimlilik <= 1) kodSev = 'orta';
  const sira = { dusuk: 0, orta: 1, yuksek: 2 };
  const genel = sira[kulSev] >= sira[kodSev] ? kulSev : kodSev;
  return { kullanici: kulSev, kod: kodSev, genel };
}

export function ongoruSatiri(o) {
  const s = seviye(o);
  const k = o.kullanici;
  const toplam = k.ekran + k.dugme + k.terim + k.durum;
  return `Sadelik öngörüsü: ${ETIKET[s.genel]} · kullanıcıya yeni ${toplam} · kod ~${o.kod.satir} satır, +${o.kod.yeniDosya} dosya, +${o.kod.bagimlilik} bağımlılık`;
}

// İş dosyasına yazılacak bölüm: başlık, tek satırlık seviye, sonra plandaki gövde.
export function bolumMetni(o) {
  return `## Sadelik öngörüsü\n${ongoruSatiri(o)}\n${o.govde}\n`;
}

const DISLA_RE = /(^|\/)test\/|(^|\/)kapi\/|\.test\.[^/]+$|^PLAN\.md$|^epic\/[^/]+\/is\.md$/;
const gitKos = (kok, args) => spawnSync('git', args, { cwd: kok, encoding: 'utf8', maxBuffer: 64 << 20 });
const gitMetin = (kok, nesne) => {
  const r = gitKos(kok, ['show', nesne]);
  return r.status === 0 ? r.stdout : null;
};
const satirSay = (m) => {
  if (!m) return 0;
  const s = m.replace(/\r\n/g, '\n');
  return s.endsWith('\n') ? s.slice(0, -1).split('\n').length : s.split('\n').length;
};

function pkgAnahtarlari(metin) {
  const kume = new Set();
  if (!metin) return kume;
  try {
    const p = JSON.parse(metin);
    for (const alan of ['dependencies', 'devDependencies']) {
      if (p && typeof p[alan] === 'object' && p[alan] !== null) {
        for (const k of Object.keys(p[alan])) kume.add(`${alan}:${k}`);
      }
    }
  } catch {}
  return kume;
}

export function kodOlc({ kok, storyler = [], haric = [] }) {
  const haricKume = new Set(haric);
  const disla = (f) => !f || DISLA_RE.test(f) || haricKume.has(f);
  const dosyalar = new Set();
  const yeniDosyalar = new Set();
  const yeniBagimliliklar = new Set();
  const netSatir = new Map();
  let satir = 0;
  let sahneBakildi = false;

  const numstatIsle = (cikti, oncekiRef, sonrakiRef) => {
    const pkgYollari = [];
    for (const l of (cikti || '').split('\n')) {
      if (!l) continue;
      const [ekS, silS, yol] = l.split('\t');
      if (disla(yol)) continue;
      dosyalar.add(yol);
      const ek = Number(ekS) || 0;
      const sil = Number(silS) || 0;
      satir += ek + sil;
      netSatir.set(yol, (netSatir.get(yol) || 0) + (ek - sil));
      if (yol === 'package.json' || yol.endsWith('/package.json')) pkgYollari.push(yol);
    }
    for (const yol of pkgYollari) {
      const once = pkgAnahtarlari(gitMetin(kok, `${oncekiRef}:${yol}`));
      const sonra = pkgAnahtarlari(gitMetin(kok, `${sonrakiRef}:${yol}`));
      for (const k of sonra) if (!once.has(k)) yeniBagimliliklar.add(`${yol}::${k}`);
    }
  };

  for (const s of storyler) {
    const no = typeof s === 'object' && s !== null ? Number(s.no) : Number(s);
    const sha = (gitKos(kok, ['log', '-1', '--format=%H', `--grep=^adım ${no}: `]).stdout || '').trim();
    if (sha) {
      numstatIsle(gitKos(kok, ['show', '--numstat', '--no-renames', '--format=', sha]).stdout, `${sha}^`, sha);
      for (const yol of (gitKos(kok, ['show', '--diff-filter=A', '--no-renames', '--name-only', '--format=', sha]).stdout || '').split('\n')) {
        if (!disla(yol)) yeniDosyalar.add(yol);
      }
    } else if (!sahneBakildi) {
      sahneBakildi = true;
      numstatIsle(gitKos(kok, ['diff', '--cached', '--numstat', '--no-renames']).stdout, 'HEAD', '');
      for (const yol of (gitKos(kok, ['diff', '--cached', '--diff-filter=A', '--no-renames', '--name-only']).stdout || '').split('\n')) {
        if (!disla(yol)) yeniDosyalar.add(yol);
      }
    }
  }

  const buyuyen = [];
  for (const [yol, fark] of netSatir) {
    if (fark <= 0) continue;
    let sonMetin = gitMetin(kok, `:${yol}`);
    if (sonMetin === null) {
      const tam = join(kok, yol);
      if (existsSync(tam)) sonMetin = readFileSync(tam, 'utf8');
    }
    if (satirSay(sonMetin) > 500) buyuyen.push(yol);
  }

  return { dosya: dosyalar.size, satir, yeniDosya: yeniDosyalar.size, bagimlilik: yeniBagimliliklar.size, buyuyen };
}

export function raporMetni({ ongoru, gercek }) {
  const kodSev = seviye({ kullanici: { ekran: 0, dugme: 0, terim: 0, durum: 0 }, kod: gercek }).kod;
  const ongoruEtiket = ongoru ? ETIKET[seviye(ongoru).genel] : 'yok';
  const cift = (oDeger, gDeger, yaklasik = false) => `${ongoru ? (yaklasik ? `~${oDeger}` : oDeger) : 'yok'}→${gDeger}`;
  const ilk = `Sadelik raporu: öngörü ${ongoruEtiket} → gerçek kod ${ETIKET[kodSev]} · dosya ${cift(ongoru?.kod?.dosya, gercek.dosya)}, satır ${cift(ongoru?.kod?.satir, gercek.satir, true)}, yeni dosya ${cift(ongoru?.kod?.yeniDosya, gercek.yeniDosya)}, bağımlılık ${cift(ongoru?.kod?.bagimlilik, gercek.bagimlilik)}`;
  let kulMetin = 'yok';
  if (ongoru?.kullanici) {
    const ham = (ongoru.govde || '').split(/\r?\n/).find((s) => s.trim().toLocaleLowerCase('tr').startsWith('- kullanıcıya yeni:'));
    const k = ongoru.kullanici;
    kulMetin = ham ? ham.slice(ham.indexOf(':') + 1).trim() : `ekran ${k.ekran}, düğme/karar ${k.dugme}, terim ${k.terim}, durum ${k.durum}`;
  }
  const satirlar = ['## Sadelik raporu', ilk, `- Kullanıcıya yeni (yalnız öngörü): ${kulMetin}`];
  if (gercek.buyuyen?.length) satirlar.push(`- Büyüyen dosya: ${gercek.buyuyen.join(', ')}`);
  return satirlar.join('\n') + '\n';
}

function bolumGuncelle(metin, yeniBolum) {
  const satirlar = String(metin ?? '').split(/\r?\n/);
  const i = satirlar.findIndex((s) => /^#{2,3}[ \t]+sadelik raporu[ \t\r]*$/.test(s.toLocaleLowerCase('tr')));
  const temizBolum = yeniBolum.replace(/\n+$/, '');
  if (i < 0) {
    const on = String(metin ?? '').replace(/\s+$/, '');
    return (on ? `${on}\n\n` : '') + temizBolum + '\n';
  }
  let son = satirlar.length;
  for (let j = i + 1; j < satirlar.length; j++) {
    if (/^#/.test(satirlar[j])) { son = j; break; }
  }
  const on = satirlar.slice(0, i).join('\n').replace(/\s+$/, '');
  const arka = satirlar.slice(son).join('\n').replace(/^\s+/, '');
  return (on ? `${on}\n\n` : '') + temizBolum + (arka ? `\n\n${arka.replace(/\s+$/, '')}\n` : '\n');
}

export function epicSonu({ kok, planMetni, n }) {
  const hedef = Number(n);
  const { kategoriler } = parse(String(planMetni ?? ''));
  const epic = kategoriler.find((k) => k.no !== null && k.adimlar.some((a) => a.no === hedef));
  if (!epic) return null;
  if (epic.adimlar.some((a) => a.no !== hedef && !a.bitti)) return null;
  // `- Tartışma: epic/<no>` alanı klasörü gösterir, iş dosyası her zaman epic/<no>/is.md
  const isGoreli = `epic/${epic.no}/is.md`;
  const isYol = join(kok, isGoreli);
  if (!existsSync(isYol)) return null;
  const isMetni = readFileSync(isYol, 'utf8');
  const okunan = ongoruOku(isMetni);
  const ongoru = okunan && !okunan.hata ? okunan : null;
  const gercek = kodOlc({ kok, storyler: epic.adimlar, haric: [isGoreli] });
  const rapor = raporMetni({ ongoru, gercek });
  writeFileSync(isYol, bolumGuncelle(isMetni, rapor));
  const ga = gitKos(kok, ['add', '--', isGoreli]);
  if (ga.status !== 0) throw new Error((ga.stderr || ga.stdout || 'git add başarısız').trim());
  return rapor.split('\n')[1];
}
