// Masaüstü uygulamasının köprüsü: panel sunucusunu boş yerel portta açar, yalnız o sunucuya sorar.
// Electron'a bağımlı değildir; ana.mjs bu fonksiyonları IPC üzerinden ekrana açar.

import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// MDK kökü: geliştirmede bu dosyanın bir üstü; paketlenmiş uygulamada ana.mjs process.resourcesPath/mdk verir.
const VARSAYILAN_MDK = join(dirname(fileURLToPath(import.meta.url)), '..');

// Panel sunucusunu boş bir yerel portta (0) açar. 4747 doluysa işletim sistemi başka port verir.
// Panel MDK kökünden yüklenir (paketin içinde uygulama.asar dışında, resources/mdk altında).
export async function uygulamaBaslat({ kok, mdkKok = VARSAYILAN_MDK }) {
  const { baslat } = await import(pathToFileURL(join(mdkKok, 'panel', 'sunucu.mjs')).href);
  const sunucu = await baslat(kok, 0);
  const taban = `http://127.0.0.1:${sunucu.port}`;
  return { taban, kapat: () => sunucu.kapat() };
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
