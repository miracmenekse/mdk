// Masaüstü uygulamasının köprüsü: panel sunucusunu boş yerel portta açar, yalnız o sunucuya sorar.
// Electron'a bağımlı değildir; ana.mjs bu fonksiyonları IPC üzerinden ekrana açar.

import { spawn } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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

// Verilen PATH'teki ilk çalıştırılabilir node dosyasının tam yolunu döner; yoksa null.
export function nodeBul(env = process.env) {
  const ad = process.platform === 'win32' ? 'node.exe' : 'node';
  for (const dizin of String(env?.PATH || '').split(delimiter)) {
    if (!dizin) continue;
    const yol = join(dizin, ad);
    try {
      if (process.platform === 'win32') accessSync(yol);
      else accessSync(yol, constants.X_OK);
      return yol;
    } catch {}
  }
  return null;
}

// MDK kökü: geliştirmede bu dosyanın bir üstü; paketlenmiş uygulamada ana.mjs process.resourcesPath/mdk verir.
const VARSAYILAN_MDK = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUNUCU_COCUK = join(dirname(fileURLToPath(import.meta.url)), 'sunucu-cocuk.mjs');
const ACILIS_ZAMAN_ASIMI_MS = 15000;

// Panel sunucusunu ayrı bir süreçte (Node kipi) boş bir yerel portta (0) açar. 4747 doluysa işletim sistemi başka port verir.
// Süreç process.execPath ile çalışır: Electron'da ELECTRON_RUN_AS_NODE ile Node gibi, düz Node'da doğrudan.
// Panel MDK kökünden yüklenir (paketin içinde uygulama.asar dışında, resources/mdk altında).
export function uygulamaBaslat({ kok, mdkKok = VARSAYILAN_MDK }) {
  const cocuk = spawn(nodeBul(yolGenislet(process.env)) ?? process.execPath, [SUNUCU_COCUK, kok, mdkKok], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    stdio: ['pipe', 'pipe', 'inherit'],
  });

  // süreç çoktan çıkmışken stdin'e yazmak hata verir; bu hata yutulur (kapatma zaten çıkışı bekler)
  cocuk.stdin.on('error', () => {});

  let hazir = false;
  let tampon = '';
  let zamanAsimi = null;

  const taban = new Promise((coz, reddet) => {
    const bitir = (f) => (deger) => {
      if (hazir) return;
      hazir = true;
      clearTimeout(zamanAsimi);
      f(deger);
    };
    const basarisiz = bitir(reddet);
    zamanAsimi = setTimeout(() => {
      basarisiz(new Error('panel sunucusu açılmadı (zaman aşımı)'));
      cocuk.kill('SIGKILL');
    }, ACILIS_ZAMAN_ASIMI_MS);

    cocuk.stdout.setEncoding('utf8');
    cocuk.stdout.on('data', (parca) => {
      // açıldıktan sonra da akış boşaltılır; yoksa süreç dolu boruda takılır
      if (hazir) return;
      tampon += parca;
      let sira;
      while ((sira = tampon.indexOf('\n')) !== -1) {
        const satir = tampon.slice(0, sira);
        tampon = tampon.slice(sira + 1);
        let veri = null;
        try { veri = JSON.parse(satir); } catch { continue; }
        if (Number.isInteger(veri?.port) && veri.port > 0) {
          bitir(coz)(`http://127.0.0.1:${veri.port}`);
          return;
        }
      }
    });
    cocuk.on('error', basarisiz);
    cocuk.once('exit', (kod) => basarisiz(new Error(`panel sunucusu açılmadan çıktı (kod ${kod})`)));
  });

  let kapanis = null;
  // Süreci kapatır ve çıkmasını bekler; zaten çıktıysa hemen döner.
  const kapat = () => {
    kapanis ??= new Promise((coz) => {
      if (cocuk.exitCode !== null || cocuk.signalCode !== null) return coz();
      cocuk.once('exit', () => { clearTimeout(zorla); coz(); });
      cocuk.stdin.end();
      cocuk.kill('SIGTERM');
      const zorla = setTimeout(() => cocuk.kill('SIGKILL'), 4000);
    });
    return kapanis;
  };

  return taban.then((adres) => ({ taban: adres, kapat }), (hata) => {
    cocuk.kill('SIGKILL');
    throw hata;
  });
}

// Yalnız tabanın kendi kökenine (origin) giden, "/" ile başlayan yollar kabul edilir.
// "//ornek.com", "https://..." ve göreli "api/durum" reddedilir; ağ dışına çıkılmaz.
function adresiDogrula(taban, yol) {
  if (typeof yol !== 'string' || !yol.startsWith('/') || yol.startsWith('//')) {
    throw new Error('yalnız yerel sunucunun / ile başlayan yolları kabul edilir');
  }
  const adres = new URL(yol, taban);
  if (adres.origin !== new URL(taban).origin) {
    throw new Error('başka bir kökene istek yapılamaz');
  }
  return adres.href;
}

// GET (govde yoksa) ya da JSON POST. Yanıt JSON olarak döner; hata durumunda da gövde döner.
export async function apiCagir(taban, yol, govde) {
  const adres = adresiDogrula(taban, yol);
  const istek = govde === undefined
    ? { method: 'GET' }
    : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(govde) };
  const yanit = await fetch(adres, istek);
  const metin = await yanit.text();
  try {
    return JSON.parse(metin);
  } catch {
    throw new Error(`sunucu JSON dönmedi (${yanit.status})`);
  }
}

// /olay SSE akışını satır satır okur; her "data:" olayında geriCagir(veri) çağrılır.
// { durdur } ile akış kesilir.
export function olayDinle(taban, geriCagir) {
  const denetim = new AbortController();
  (async () => {
    try {
      const yanit = await fetch(adresiDogrula(taban, '/olay'), { headers: { accept: 'text/event-stream' }, signal: denetim.signal });
      const okuyucu = yanit.body.getReader();
      const kod = new TextDecoder();
      let tampon = '';
      for (;;) {
        const { done, value } = await okuyucu.read();
        if (done) break;
        tampon += kod.decode(value, { stream: true });
        let ayrac;
        while ((ayrac = tampon.indexOf('\n\n')) !== -1) {
          const olay = tampon.slice(0, ayrac);
          tampon = tampon.slice(ayrac + 2);
          const satirlar = olay.split('\n').filter((s) => s.startsWith('data:'));
          if (!satirlar.length) continue;
          try {
            geriCagir(JSON.parse(satirlar.map((s) => s.slice(5).trimStart()).join('\n')));
          } catch {
            // bozuk olay atlanır; akış sürer
          }
        }
      }
    } catch {
      // durdurma ya da sunucunun kapanması: sessizce biter
    }
  })();
  return { durdur: () => denetim.abort() };
}
