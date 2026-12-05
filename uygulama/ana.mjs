// Electron ana süreci: panel sunucusunu kendiliğinden açar, pencereyi onun verisiyle doldurur.
// Proje kökü: MDK_PROJE ortam değişkeni, yoksa çalışma dizini.

import { app, BrowserWindow, ipcMain } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { uygulamaBaslat, apiCagir, olayDinle } from './kopru.mjs';

const burada = dirname(fileURLToPath(import.meta.url));
let sunucu = null;
let dinleyici = null;

app.whenReady().then(async () => {
  const kok = process.env.MDK_PROJE || process.cwd();
  sunucu = await uygulamaBaslat({ kok });

  // ekran yalnız bu iki kanaldan konuşur; her şey yerel sunucuya gider
  ipcMain.handle('mdk:api', (_olay, yol, govde) => apiCagir(sunucu.taban, yol, govde));

  const pencere = new BrowserWindow({
    width: 1440,
    height: 900,
    backgroundColor: '#14161a',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(burada, 'preload.cjs'),
    },
  });

  // canlı olaylar pencereye iletilir; pencere kapanırsa iletim durur
  dinleyici = olayDinle(sunucu.taban, (veri) => {
    if (!pencere.isDestroyed()) pencere.webContents.send('mdk:olay', veri);
  });
  pencere.on('closed', () => dinleyici?.durdur());

  await pencere.loadFile(join(burada, 'ekran', 'index.html'));
}).catch((hata) => {
  // açılış başarısızsa sessizce kalmaz: hata yazılır, uygulama çıkar
  console.error('MDK açılamadı:', hata);
  app.quit();
});

// tüm pencereler kapanınca uygulama çıkar; çıkışta sunucu da durur
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => {
  dinleyici?.durdur();
  sunucu?.kapat();
});
