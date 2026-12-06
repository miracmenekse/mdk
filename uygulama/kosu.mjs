// Koşu yöneticisi (story 261): story'leri tek tek ve sırayla koşturur; kota dolunca bekler ve kendiliğinden sürdürür.
// İçe aktarımda yan etki yoktur; süreç çalıştırıcı, saat ve zamanlayıcı dışarıdan enjekte edilebilir.

import { spawn as varsayilanSpawn } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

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
  spawn = varsayilanSpawn,
  simdi = Date.now,
  zamanlayici = setTimeout,
  beklemeDk = 30,
  olay = () => {},
}) {
  const bekleyenYolu = join(kok, BEKLEYEN_DOSYA);
  let calisan = null;
  let sira = [];
  let bekleyen = null;
  const son = {};
  let cikti = [];
  let aktifCocuk = null;
  let aktifZamanlayici = null;

  function durum() {
    return {
      calisan,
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
    try {
      const veri = JSON.parse(readFileSync(join(kok, 'durum.json'), 'utf8'));
      if (typeof veri?.acilis === 'string' && Number.isFinite(Date.parse(veri.acilis))) {
        return veri.acilis;
      }
    } catch {}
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

  function siradakiniBaslat() {
    if (calisan !== null || bekleyen !== null || sira.length === 0) return;
    const no = sira.shift();
    calisan = no;
    cikti = [];
    olay({ tur: 'basla', no, ileti: 'koşu başladı', durum: durum() });

    const env = yolGenislet({ ...process.env, ELECTRON_RUN_AS_NODE: '1' });
    const cocuk = spawn(process.execPath, [adimBetigi, String(no)], { cwd: kok, env });
    aktifCocuk = { cocuk, no, durduruldu: false, bittiCoz: null };
    cocuk.stdin?.end();

    let tamponOut = '';
    let tamponErr = '';
    const satirEkle = (satir) => {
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

    let kapandi = false;
    const sonlandir = (hamKod) => {
      if (kapandi) return;
      kapandi = true;
      if (tamponOut) { satirEkle(tamponOut); tamponOut = ''; }
      if (tamponErr) { satirEkle(tamponErr); tamponErr = ''; }

      const baglam = aktifCocuk;
      aktifCocuk = null;
      calisan = null;

      if (baglam?.durduruldu) {
        baglam.bittiCoz?.();
        return;
      }

      const kod = typeof hamKod === 'number' ? hamKod : -1;
      const ileti = cikisIletisi(kod);
      son[no] = { kod, ileti, cikti: [...cikti] };

      if (kod === 0) {
        if (sira.length === 0) bekleyenDosyaSil();
        olay({ tur: 'bitti', no, kod: 0, ileti, durum: durum() });
        siradakiniBaslat();
        return;
      }

      if (kod === 6) {
        const kalanlar = [no, ...sira];
        sira = [];
        const acilis = acilisHesapla();
        beklemeKur(kalanlar, acilis, true);
        olay({ tur: 'bekliyor', no, kod: 6, ileti, acilis, durum: durum() });
        return;
      }

      sira = [];
      bekleyenDosyaSil();
      olay({ tur: 'durdu', no, kod, ileti, durum: durum() });
    };

    cocuk.on('error', () => sonlandir(-1));
    cocuk.on('close', (kod) => sonlandir(kod));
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
    const ilgiliNo = calisan ?? bekleyen?.nolar?.[0] ?? sira[0] ?? null;
    zamanlayiciBirak();
    sira = [];
    bekleyen = null;
    bekleyenDosyaSil();

    if (aktifCocuk) {
      const baglam = aktifCocuk;
      baglam.durduruldu = true;
      await new Promise((coz) => {
        baglam.bittiCoz = coz;
        try { baglam.cocuk.kill('SIGTERM'); } catch { coz(); }
      });
      aktifCocuk = null;
      calisan = null;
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
