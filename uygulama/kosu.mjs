// Koşu yöneticisi (story 261, 289): bağımsız story'leri paralel, çakışan ya da tekil olanları sırayla koşturur; kota dolunca bekler ve sürdürür.
// İçe aktarımda yan etki yoktur; süreç çalıştırıcı, saat ve zamanlayıcı dışarıdan enjekte edilebilir.

import { spawn as varsayilanSpawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

function mdkKokuBul() {
  const buDizin = dirname(fileURLToPath(import.meta.url));
  const adaylar = [join(buDizin, '..')];
  try { adaylar.push(join(realpathSync(join(buDizin, '..', 'panel')), '..')); } catch {}
  try { adaylar.push(join(realpathSync(join(buDizin, 'node_modules')), '..', '..')); } catch {}
  for (const aday of adaylar) {
    if (existsSync(join(aday, 'mdk-bagimsiz.mjs')) && existsSync(join(aday, 'mdk-ortak.mjs'))) {
      return aday;
    }
  }
  return null;
}

const bulunanMdkKok = mdkKokuBul();
const bagimsizMod = bulunanMdkKok
  ? await import(pathToFileURL(join(bulunanMdkKok, 'mdk-bagimsiz.mjs')).href)
  : null;
const ortakMod = bulunanMdkKok
  ? await import(pathToFileURL(join(bulunanMdkKok, 'mdk-ortak.mjs')).href)
  : null;

const baslatilabilir = bagimsizMod?.baslatilabilir
  ?? ((_plan, sira = [], calisanlar = []) => (calisanlar.length === 0 && sira.length > 0 ? [sira[0]] : []));
const paralelTavan = bagimsizMod?.paralelTavan ?? (() => 1);
const storyDosyalari = bagimsizMod?.storyDosyalari ?? (() => ({ dosyalar: [], bagli: [], tekil: true }));
const adimBlogu = ortakMod?.adimBlogu ?? (() => '');
const agacOldur = ortakMod?.agacOldur ?? ((pid, sinyal = 'SIGTERM') => {
  try { process.kill(pid, sinyal); } catch {}
});

const BEKLEYEN_DOSYA = '.mdk-bekleyen.json';
const CIKTI_SINIRI = 200;

const CIKIS_SOZLUGU = {
  0: 'geçti',
  2: 'modeller tükendi, Haiku\'ya devredilecek',
  3: 'bu story başka bir yürütücüye ait',
  4: 'ön koşul sağlanmadı (çalışma ağacı temiz değil, regresyon kırmızı ya da kapı üretilemedi)',
  5: 'taslak ya da Epic onayı bekleniyor',
  6: 'kota doldu, açılış saatinde kendiliğinden sürecek',
  8: 'modeller başka bir koşuda kilitli (meşgul)',
  9: 'ana dala alınırken çakıştı',
  10: 'birleştirmeye hazır (ana kopyada commit edilmemiş iş var)',
};

// Çıkış kodunu kullanıcıya dönük düz Türkçe iletiye çevirir; asla sayısal kod göstermez.
export function cikisIletisi(kod) {
  if (typeof kod === 'number' && Object.hasOwn(CIKIS_SOZLUGU, kod)) {
    return CIKIS_SOZLUGU[kod];
  }
  return 'beklenmeyen bir sorun';
}

// Finder'dan açılan uygulamada node ve yürütücülerin bulunması için standart ikili dizinlerini PATH'e ekler.
export function yolGenislet(env = process.env) {
  const kopya = { ...env };
  if (process.platform === 'win32') return kopya;
  const ev = kopya.HOME || homedir();
  const parcalar = String(kopya.PATH || '').split(delimiter).filter(Boolean);
  const ekler = [
    '/opt/homebrew/bin',
    '/usr/local/bin',
    join(ev, '.local', 'bin'),
    join(ev, '.opencode', 'bin'),
  ];
  for (const dizin of ekler) {
    if (!parcalar.includes(dizin)) parcalar.push(dizin);
  }
  kopya.PATH = parcalar.join(delimiter);
  return kopya;
}

export function kosuYoneticisi({
  kok,
  mdkKok,
  adimBetigi = join(mdkKok, 'mdk-adim.mjs'),
  isciBetigi = join(mdkKok, 'mdk-isci.mjs'),
  spawn = varsayilanSpawn,
  simdi = Date.now,
  zamanlayici = setTimeout,
  beklemeDk = 30,
  olay = () => {},
  // açılışta yarıda kalan koşuları toparlayan uzlaştırıcı (333; mdk-uzlas.mjs)
  uzlas = (k) => import(pathToFileURL(join(mdkKok, 'mdk-uzlas.mjs')).href).then((m) => m.uzlastir(k)),
}) {
  const bekleyenYolu = join(kok, BEKLEYEN_DOSYA);
  const calisanlar = new Map();
  let sira = [];
  let bekleyen = null;
  let kotaModu = false;
  let kotaNolar = [];
  const son = {};
  let cikti = [];
  let aktifZamanlayici = null;
  // koşu yöneticisi başlarken bir kez: ölü koşuların worktree'si silinir, story'leri yeniden bekler (hata koşuyu durdurmaz)
  Promise.resolve().then(() => uzlas(kok)).catch(() => {});

  function ilkCalisan() {
    return calisanlar.size > 0 ? calisanlar.keys().next().value : null;
  }

  function durum() {
    const calisanListe = [...calisanlar.keys()];
    return {
      calisan: calisanListe.length > 0 ? calisanListe[0] : null,
      calisanlar: calisanListe,
      sira: [...sira],
      bekleyen: bekleyen ? { nolar: [...bekleyen.nolar], acilis: bekleyen.acilis } : null,
      son: Object.fromEntries(Object.entries(son).map(([k, v]) => [k, { ...v, cikti: [...v.cikti] }])),
      cikti: [...cikti],
    };
  }

  function bekleyenDosyaSil() {
    try {
      if (existsSync(bekleyenYolu)) unlinkSync(bekleyenYolu);
    } catch {}
  }

  function zamanlayiciBirak() {
    if (!aktifZamanlayici) return;
    aktifZamanlayici.iptal = true;
    try { clearTimeout(aktifZamanlayici.kol); } catch {}
    aktifZamanlayici = null;
  }

  function acilisHesapla() {
    const adayYollar = [join(kok, 'durum.json')];
    const durumDizini = join(kok, '.mdk-log', 'durum');
    try {
      if (existsSync(durumDizini)) {
        for (const ad of readdirSync(durumDizini)) {
          if (ad.endsWith('.json')) adayYollar.push(join(durumDizini, ad));
        }
      }
    } catch {}

    let enGecIso = null;
    let enGecMs = -Infinity;
    for (const yol of adayYollar) {
      try {
        const veri = JSON.parse(readFileSync(yol, 'utf8'));
        if (typeof veri?.acilis === 'string') {
          const ms = Date.parse(veri.acilis);
          if (Number.isFinite(ms) && ms > enGecMs) {
            enGecMs = ms;
            enGecIso = veri.acilis;
          }
        }
      } catch {}
    }

    if (enGecIso !== null) return enGecIso;
    return new Date(simdi() + beklemeDk * 60 * 1000).toISOString();
  }

  function beklemeKur(nolar, acilis, diskeYaz = true) {
    zamanlayiciBirak();
    bekleyen = { nolar: [...nolar], acilis };
    if (diskeYaz) {
      writeFileSync(bekleyenYolu, JSON.stringify(bekleyen, null, 2));
    }
    const gecikme = Math.max(0, Date.parse(acilis) - simdi());
    const kayit = { iptal: false, kol: null };
    aktifZamanlayici = kayit;
    kayit.kol = zamanlayici(() => {
      if (kayit.iptal) return;
      aktifZamanlayici = null;
      const yeniden = bekleyen ? [...bekleyen.nolar] : [];
      bekleyen = null;
      bekleyenDosyaSil();
      if (yeniden.length > 0) {
        sira.push(...yeniden);
        siradakiniBaslat();
      }
    }, gecikme);
  }

  function kotaKontrolEt() {
    if (!kotaModu || calisanlar.size > 0) return;
    const kalanlar = [...kotaNolar, ...sira];
    const ilkNo = kotaNolar[0];
    kotaModu = false;
    kotaNolar = [];
    sira = [];
    const acilis = acilisHesapla();
    const ileti = cikisIletisi(6);
    beklemeKur(kalanlar, acilis, true);
    olay({ tur: 'bekliyor', no: ilkNo, kod: 6, ileti, acilis, durum: durum() });
  }

  function storyBaslat(no, betik) {
    if (calisanlar.size === 0) cikti = [];
    const baglam = {
      cocuk: null,
      no,
      cikti: [],
      kapandi: false,
      durduruldu: false,
      bittiCoz: null,
    };
    calisanlar.set(no, baglam);
    olay({ tur: 'basla', no, ileti: 'koşu başladı', durum: durum() });

    const env = yolGenislet({ ...process.env, ELECTRON_RUN_AS_NODE: '1' });
    const cocuk = spawn(process.execPath, [betik, String(no)], {
      cwd: kok,
      env,
      detached: process.platform !== 'win32',
    });
    baglam.cocuk = cocuk;
    cocuk.stdin?.end();

    let tamponOut = '';
    let tamponErr = '';
    const satirEkle = (satir) => {
      baglam.cikti.push(satir);
      if (baglam.cikti.length > CIKTI_SINIRI) {
        baglam.cikti.splice(0, baglam.cikti.length - CIKTI_SINIRI);
      }
      cikti.push(satir);
      if (cikti.length > CIKTI_SINIRI) cikti.splice(0, cikti.length - CIKTI_SINIRI);
    };
    const parcaIsle = (onceki, parca) => {
      const parcalar = (onceki + String(parca)).split(/\r?\n/);
      const kalan = parcalar.pop() ?? '';
      for (const s of parcalar) satirEkle(s);
      return kalan;
    };
    cocuk.stdout?.on('data', (p) => { tamponOut = parcaIsle(tamponOut, p); });
    cocuk.stderr?.on('data', (p) => { tamponErr = parcaIsle(tamponErr, p); });

    const sonlandir = (hamKod) => {
      if (baglam.kapandi) return;
      baglam.kapandi = true;
      if (tamponOut) { satirEkle(tamponOut); tamponOut = ''; }
      if (tamponErr) { satirEkle(tamponErr); tamponErr = ''; }

      calisanlar.delete(no);

      if (baglam.durduruldu) {
        baglam.bittiCoz?.();
        return;
      }

      const kod = typeof hamKod === 'number' ? hamKod : -1;
      const ileti = cikisIletisi(kod);

      if (kod === 8 && calisanlar.size > 0) {
        sira.unshift(no);
        kotaKontrolEt();
        return;
      }

      son[no] = { kod, ileti, cikti: [...baglam.cikti] };

      if (kod === 0 || kod === 10) {
        if (!kotaModu && sira.length === 0 && calisanlar.size === 0) bekleyenDosyaSil();
        olay({ tur: 'bitti', no, kod, ileti, durum: durum() });
        if (kotaModu) {
          kotaKontrolEt();
        } else {
          siradakiniBaslat();
        }
        return;
      }

      if (kod === 6) {
        kotaModu = true;
        kotaNolar.push(no);
        kotaKontrolEt();
        return;
      }

      sira = [];
      if (!kotaModu && calisanlar.size === 0) bekleyenDosyaSil();
      olay({ tur: 'durdu', no, kod, ileti, durum: durum() });
      kotaKontrolEt();
    };

    cocuk.on('error', () => sonlandir(-1));
    cocuk.on('close', (kod) => sonlandir(kod));
  }

  function siradakiniBaslat() {
    if (bekleyen !== null || kotaModu || sira.length === 0) return;

    let plan = '';
    try {
      plan = readFileSync(join(kok, 'PLAN.md'), 'utf8');
    } catch {}

    const tavan = paralelTavan(plan);
    const secilenler = baslatilabilir(plan, sira, [...calisanlar.keys()], tavan);
    if (secilenler.length === 0) return;

    for (const no of secilenler) {
      if (bekleyen !== null || kotaModu) break;
      const idx = sira.indexOf(no);
      if (idx === -1 || calisanlar.has(no)) continue;
      sira.splice(idx, 1);

      const { tekil } = storyDosyalari(adimBlogu(plan, no));
      storyBaslat(no, tekil ? adimBetigi : isciBetigi);
    }
  }

  function kostur(girdi) {
    const liste = Array.isArray(girdi) ? girdi : (Array.isArray(girdi?.nolar) ? girdi.nolar : []);
    if (liste.length === 0) return durum();
    if (bekleyen) {
      bekleyen.nolar.push(...liste);
      writeFileSync(bekleyenYolu, JSON.stringify(bekleyen, null, 2));
      return durum();
    }
    sira.push(...liste);
    siradakiniBaslat();
    return durum();
  }

  async function durdur() {
    const ilgiliNo = ilkCalisan() ?? kotaNolar[0] ?? bekleyen?.nolar?.[0] ?? sira[0] ?? null;
    zamanlayiciBirak();
    sira = [];
    kotaModu = false;
    kotaNolar = [];
    bekleyen = null;
    bekleyenDosyaSil();

    const aktifler = [...calisanlar.values()];
    if (aktifler.length > 0) {
      const beklemeler = aktifler.map((baglam) => {
        baglam.durduruldu = true;
        if (baglam.kapandi) return Promise.resolve();
        return new Promise((coz) => {
          baglam.bittiCoz = coz;
        });
      });

      await Promise.all(aktifler.map(async (baglam) => {
        if (baglam.cocuk?.pid) {
          try { await agacOldur(baglam.cocuk.pid, 'SIGTERM'); } catch {}
        }
        try {
          baglam.cocuk?.kill?.('SIGTERM');
        } catch {
          baglam.bittiCoz?.();
        }
      }));

      await Promise.all(beklemeler);
      calisanlar.clear();
    }

    olay({ tur: 'durdu', no: ilgiliNo, ileti: 'koşu durduruldu', durum: durum() });
    return durum();
  }

  // Önceki oturumdan kalan bekleme varsa yükle ve kalan süre için zamanlayıcı kur
  try {
    if (existsSync(bekleyenYolu)) {
      const kayitli = JSON.parse(readFileSync(bekleyenYolu, 'utf8'));
      if (
        Array.isArray(kayitli?.nolar) &&
        kayitli.nolar.length > 0 &&
        typeof kayitli?.acilis === 'string' &&
        Number.isFinite(Date.parse(kayitli.acilis))
      ) {
        beklemeKur(kayitli.nolar, kayitli.acilis, false);
      }
    }
  } catch {}

  return { kostur, durdur, durum, zamanlayiciBirak };
}
