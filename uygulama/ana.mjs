// Electron ana süreci: panel sunucusunu kendiliğinden açar, pencereyi onun verisiyle doldurur.
// Proje klasörü: MDK_PROJE (geliştirici geçersiz kılma) → kayıtlı ayar (userData/ayar.json) → seçme penceresi.
// Paketlenmiş uygulamada MDK betikleri process.resourcesPath/mdk altındadır.

import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { uygulamaBaslat, apiCagir, olayDinle } from './kopru.mjs';
import { ayarOku, ayarYaz, projeGecerli } from './ayar.mjs';

const burada = dirname(fileURLToPath(import.meta.url));
let sunucu = null;
let dinleyici = null;

// Paketliyken panel çocuk süreçleri process.execPath ile (node gibi) çalışır; Electron'u Node modunda açmak için bu ortam değişkeni gerekir.
// Ana süreç zaten açılmış olduğundan bu değişken yalnız çocuk süreçleri etkiler.
if (app.isPackaged) process.env.ELECTRON_RUN_AS_NODE = '1';

const mdkKok = app.isPackaged ? join(process.resourcesPath, 'mdk') : join(burada, '..');
const ayarDosyasi = () => join(app.getPath('userData'), 'ayar.json');

// Proje klasörünü bulur: önce ortam değişkeni, sonra kayıtlı seçim, yoksa seçme penceresi (seçim kaydedilir).
// Kullanıcı vazgeçerse null döner.
async function projeSec() {
  if (process.env.MDK_PROJE) return process.env.MDK_PROJE;
  const kayitli = ayarOku(ayarDosyasi()).proje;
  if (projeGecerli(kayitli)) return kayitli;
  for (;;) {
    const secim = await dialog.showOpenDialog({
      title: 'MDK proje klasörünü seç (içinde PLAN.md olmalı)',
      properties: ['openDirectory'],
    });
    if (secim.canceled || !secim.filePaths[0]) return null;
    const dizin = secim.filePaths[0];
    if (projeGecerli(dizin)) {
      ayarYaz(ayarDosyasi(), { proje: dizin });
      return dizin;
    }
    dialog.showErrorBox('MDK', 'Bu klasörde PLAN.md yok. Proje klasörünü tekrar seç.');
  }
}

app.whenReady().then(async () => {
  const kok = await projeSec();
  if (!kok) {
    app.quit();
    return;
  }
  sunucu = await uygulamaBaslat({ kok, mdkKok });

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
