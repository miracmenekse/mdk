// Köprü: ekran yalnız window.mdk üzerinden konuşur; ipcRenderer ekrana açılmaz.
// Sandbox'lı preload CommonJS olmak zorunda olduğu için .cjs.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mdk', {
  // yerel panel API'si: yol "/" ile başlar (ör. "/api/durum"); yanıt JSON
  api: (yol, govde) => ipcRenderer.invoke('mdk:api', yol, govde),
  // canlı durum olayları; dönen fonksiyon dinlemeyi bırakır
  olay: (geriCagir) => {
    const dinle = (_olay, veri) => geriCagir(veri);
    ipcRenderer.on('mdk:olay', dinle);
    return () => ipcRenderer.removeListener('mdk:olay', dinle);
  },
  // Claude oturumu (story 252): her çağrı { epic, ... } alır; olay(cb) { epic, ...olay } verir
  oturum: {
    ac: (govde) => ipcRenderer.invoke('oturum:ac', govde),
    gonder: (govde) => ipcRenderer.invoke('oturum:gonder', govde),
    izin: (govde) => ipcRenderer.invoke('oturum:izin', govde),
    soru: (govde) => ipcRenderer.invoke('oturum:soru', govde),
    plan: (govde) => ipcRenderer.invoke('oturum:plan', govde),
    mod: (govde) => ipcRenderer.invoke('oturum:mod', govde),
    durdur: (govde) => ipcRenderer.invoke('oturum:durdur', govde),
    olay: (geriCagir) => {
      const dinle = (_olay, veri) => geriCagir(veri);
      ipcRenderer.on('oturum:olay', dinle);
      return () => ipcRenderer.removeListener('oturum:olay', dinle);
    },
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
    durum: () => ipcRenderer.invoke('kosu:durum'),
    olay: (geriCagir) => {
      const dinle = (_olay, veri) => geriCagir(veri);
      ipcRenderer.on('kosu:olay', dinle);
      return () => ipcRenderer.removeListener('kosu:olay', dinle);
    },
  },
});
