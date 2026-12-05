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
});
