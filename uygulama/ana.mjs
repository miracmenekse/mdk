// Electron ana süreci: panel sunucusunu kendiliğinden açar, pencereyi onun verisiyle doldurur.
// Proje klasörü: MDK_PROJE (geliştirici geçersiz kılma) → kayıtlı ayar (userData/ayar.json) → seçme penceresi.
// Paketlenmiş uygulamada MDK betikleri process.resourcesPath/mdk altındadır.

import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { uygulamaBaslat, apiCagir, olayDinle } from './kopru.mjs';
import { ayarOku, ayarYaz, projeGecerli } from './ayar.mjs';
import { oturumAc } from './oturum.mjs';
import { planOnayla } from './tek-onay.mjs';
import { ptyYukle, claudeBul, terminalYoneticisi } from './terminal.mjs';
import { kosuYoneticisi } from './kosu.mjs';

const burada = dirname(fileURLToPath(import.meta.url));
let sunucu = null;
let dinleyici = null;
let terminal = null;
let kosu = null;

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
  // Claude oturumları (story 252): Epic no → oturum. Olaylar pencereye "oturum:olay" ile gider, { epic, ...olay }.
  const oturumlar = new Map();
  pencere.on('closed', () => {
    dinleyici?.durdur();
    for (const o of oturumlar.values()) o.durdur().catch(() => {});
    oturumlar.clear();
  });

  ipcMain.handle('oturum:ac', async (_olay, { epic, istem, devam }) => {
    const anahtar = String(epic);
    // Aynı Epic'in açık oturumu varsa durdurulur ve yenisi açılır ("Devam et" kayıtlı kimliği sürdürür)
    const eski = oturumlar.get(anahtar);
    if (eski) {
      oturumlar.delete(anahtar);
      await eski.durdur().catch(() => {});
    }
    let bu = null;
    const o = oturumAc({
      kok,
      epic,
      istem,
      devam: Boolean(devam),
      mdkKok,
      // "Planı onayla" story'leri PLAN.md'ye yazar; yazılamazsa plan geri çevrilir
      planOnay: (plan) => planOnayla({ kok, mdkKok, epic, plan }),
      olay: (veri) => {
        // durdurulmuş ya da yerini almış oturumun olayları yok sayılır
        if (oturumlar.get(anahtar) !== bu) return;
        // hata olan oturum kapanmış sayılır: aynı Epic için yeniden açılabilsin (plan hatası hariç: oturum sürer)
        if (veri.tur === 'hata' && !veri.kapanmaz) oturumlar.delete(anahtar);
        if (!pencere.isDestroyed()) pencere.webContents.send('oturum:olay', { epic, ...veri });
      },
    });
    bu = o;
    oturumlar.set(anahtar, o);
    return { tamam: true };
  });

  // Terminal (story 257): Epic başına gerçek claude; olaylar { epic, parca } / { epic, kod } ile pencereye gider
  const pencereyeGonder = (kanal, veri) => {
    if (!pencere.isDestroyed()) pencere.webContents.send(kanal, veri);
  };
  terminal = terminalYoneticisi({
    kok,
    pty: ptyYukle(),
    claude: claudeBul(),
    mdkKok,
    veri: (epic, parca) => pencereyeGonder('terminal:veri', { epic, parca }),
    cikis: (epic, kod) => pencereyeGonder('terminal:cikis', { epic, kod }),
  });
  ipcMain.handle('terminal:ac', (_olay, { epic, istem, devam, cols, rows }) =>
    terminal.ac({ epic, istem, devam: Boolean(devam), cols, rows }));
  ipcMain.handle('terminal:yaz', (_olay, { epic, veri }) => terminal.yaz(epic, veri));
  ipcMain.handle('terminal:boyut', (_olay, { epic, cols, rows }) => terminal.boyut(epic, cols, rows));
  ipcMain.handle('terminal:tampon', (_olay, { epic }) => ({
    acik: terminal.acikMi(epic),
    tampon: terminal.tampon(epic),
  }));
  ipcMain.handle('terminal:durdur', (_olay, { epic }) => terminal.durdur(epic));
  pencere.on('closed', () => terminal?.hepsiniDurdur());

  // Koşu yöneticisi (story 261): pencere kapanınca süren koşu öldürülmez (işçi kaydını yazar), yalnız zamanlayıcı bırakılır
  kosu = kosuYoneticisi({
    kok,
    mdkKok,
    olay: (veri) => pencereyeGonder('kosu:olay', veri),
  });
  ipcMain.handle('kosu:baslat', (_olay, govde) => kosu.kostur(Array.isArray(govde) ? govde : govde?.nolar));
  ipcMain.handle('kosu:durdur', () => kosu.durdur());
  ipcMain.handle('kosu:durum', () => kosu.durum());
  pencere.on('closed', () => kosu?.zamanlayiciBirak());

  // Karar ve komut kanalları: oturum yoksa { tamam:false }; varsa ilgili yönteme iletir
  const oturumKanali = (ad, is) => ipcMain.handle(`oturum:${ad}`, async (_olay, govde) => {
    const o = oturumlar.get(String(govde?.epic));
    if (!o) return { tamam: false };
    await is(o, govde);
    return { tamam: true };
  });
  oturumKanali('gonder', (o, { metin }) => o.gonder(metin));
  oturumKanali('izin', (o, { id, izin, not }) => o.izinYanit(id, izin, not));
  oturumKanali('soru', (o, { id, cevaplar }) => o.soruYanit(id, cevaplar));
  oturumKanali('plan', (o, { id, onay, not }) => o.planYanit(id, onay, not));
  oturumKanali('mod', (o, { mod }) => o.modDegistir(mod));
  oturumKanali('durdur', (o, { epic }) => { oturumlar.delete(String(epic)); return o.durdur(); });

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
  terminal?.hepsiniDurdur();
  kosu?.zamanlayiciBirak();
  sunucu?.kapat();
});
