// Köprü: ekran yalnız window.mdk üzerinden konuşur; ipcRenderer ekrana açılmaz.
// Sandbox'lı preload CommonJS olmak zorunda olduğu için .cjs.

const { contextBridge, ipcRenderer } = require('electron');

// Panel sunucusunun taban adresi: iframe'ler yalnız buradan yüklenir.
// Sahte köprülerde sendSync yoksa boş kalır (testler preload'u kendi electron taklidiyle koşar).
const taban = typeof ipcRenderer.sendSync === 'function' ? ipcRenderer.sendSync('mdk:taban') : '';

contextBridge.exposeInMainWorld('mdk', {
  taban,
  // yerel panel API'si: yol "/" ile başlar (ör. "/api/durum"); yanıt JSON
  api: (yol, govde) => ipcRenderer.invoke('mdk:api', yol, govde),
  // canlı durum olayları; dönen fonksiyon dinlemeyi bırakır
  olay: (geriCagir) => {
    const dinle = (_olay, veri) => geriCagir(veri);
    ipcRenderer.on('mdk:olay', dinle);
    return () => ipcRenderer.removeListener('mdk:olay', dinle);
  },
  // Terminal (story 257): Epic başına gerçek claude terminali; veri/cikis dinleyici döndürür
  terminal: {
    ac: (govde) => ipcRenderer.invoke('terminal:ac', govde),
    yaz: (govde) => ipcRenderer.invoke('terminal:yaz', govde),
    boyut: (govde) => ipcRenderer.invoke('terminal:boyut', govde),
    tampon: (govde) => ipcRenderer.invoke('terminal:tampon', govde),
    durdur: (govde) => ipcRenderer.invoke('terminal:durdur', govde),
    veri: (geriCagir) => {
      const dinle = (_olay, veri) => geriCagir(veri);
      ipcRenderer.on('terminal:veri', dinle);
      return () => ipcRenderer.removeListener('terminal:veri', dinle);
    },
    cikis: (geriCagir) => {
      const dinle = (_olay, veri) => geriCagir(veri);
      ipcRenderer.on('terminal:cikis', dinle);
      return () => ipcRenderer.removeListener('terminal:cikis', dinle);
    },
  },
  // Koşu yöneticisi (story 261): story sırası koşturma, durdurma, durum ve canlı olaylar
  kosu: {
    baslat: (govde) => ipcRenderer.invoke('kosu:baslat', govde),
    durdur: () => ipcRenderer.invoke('kosu:durdur'),
    durdurNo: (govde) => ipcRenderer.invoke('kosu:durdurNo', govde),
    durum: () => ipcRenderer.invoke('kosu:durum'),
    olay: (geriCagir) => {
      const dinle = (_olay, veri) => geriCagir(veri);
      ipcRenderer.on('kosu:olay', dinle);
      return () => ipcRenderer.removeListener('kosu:olay', dinle);
    },
  },
});
