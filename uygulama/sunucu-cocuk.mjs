// Panel sunucusunun çocuk süreci: Electron ana sürecinde process.execPath Electron'dur, bu yüzden sunucu
// ayrı bir Node kipi süreçte açılır (ELECTRON_RUN_AS_NODE yalnız bu sürece verilir; ana sürece yazılmaz).
// Kullanım: node sunucu-cocuk.mjs <proje-kökü> [mdk-kökü]
// Açılınca stdout'a { "port": N } satırı basar. Stdin kapanırsa (ebeveyn öldü) ya da SIGTERM gelirse kapanır.

import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const burada = dirname(fileURLToPath(import.meta.url));
const [kok, mdkKok = join(burada, '..')] = process.argv.slice(2);

if (!kok) {
  console.error('kullanım: sunucu-cocuk.mjs <proje-kökü> [mdk-kökü]');
  process.exit(2);
}

const { baslat } = await import(pathToFileURL(join(mdkKok, 'panel', 'sunucu.mjs')).href);
const sunucu = await baslat(kok, 0);

let kapaniyor = null;
// Kapatma en çok 2 sn bekler; sunucu takılırsa süreç yine çıkar.
function kapat() {
  kapaniyor ??= Promise.race([
    sunucu.kapat().catch(() => {}),
    new Promise((coz) => setTimeout(coz, 2000)),
  ]).then(() => process.exit(0));
  return kapaniyor;
}

process.stdout.write(JSON.stringify({ port: sunucu.port }) + '\n');

process.stdin.resume();
process.stdin.on('end', kapat);
process.stdin.on('close', kapat);
process.on('SIGTERM', kapat);
process.on('SIGINT', kapat);
