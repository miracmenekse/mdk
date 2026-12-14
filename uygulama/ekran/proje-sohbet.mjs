// Proje sohbeti: Pano'dan açılan genel terminal ekranı. DOM'a dokunmaz; HTML, istem ve çağrı üretir.
export const SOHBET_ANAHTAR = 'genel';

const kac = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Genel sohbet oturumunun açılış istemi: önce durumu özetler, plan/story akışına dokunmaz.
export function sohbetIstemi() {
  return 'MDK projesinin genel sohbetisin; tüm Epic\'leri ve projeyi konuşuruz. Önce `node mdk-epic.mjs durum` çalıştır ve kısaca özetle. PLAN.md ve Epic akışı komutları koruma altında; story yazma/onay uygulamadan yapılır.';
}

export function sohbetOrtaHtml() {
  return `<h1>Proje sohbeti</h1><div id="terminal-kap" class="terminal-kap" data-anahtar="genel"></div>`;
}

export function sohbetSagHtml() {
  return '<wa-button type="button" data-sohbet="ac">Oturumu aç</wa-button><wa-button type="button" data-sohbet="yeni">Yeni sohbet</wa-button>';
}

// "ac": genel oturumu sürdürür. "yeni": önce durdurur, sonra sıfırdan açar.
export async function sohbetAc(mdk, tur) {
  const yeni = tur === 'yeni';
  if (yeni) await mdk?.terminal?.durdur?.({ epic: SOHBET_ANAHTAR });
  const sonuc = await mdk?.terminal?.ac?.({ epic: SOHBET_ANAHTAR, istem: sohbetIstemi(), devam: !yeni, kip: 'normal', cols: 100, rows: 30 });
  if (sonuc?.tamam === false) throw new Error(sonuc.hata ?? 'Oturum açılamadı');
}

export function sohbetHataHtml(e) {
  return `${sohbetSagHtml()}<p class="bos">${kac(e?.message ?? e)}</p>`;
}
